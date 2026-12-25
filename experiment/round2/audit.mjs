// Round two of the audit. Rules in PLAN.md. Run embed.mjs first.
// Writes trials.json for cleanlab.py (not committed) and ../../results/round2-models.json.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import fs from 'node:fs'
import {questions,read,save} from '../../bench/common.mjs'
import {trials} from '../bench/trials.mjs'
import {matrices} from '../bench/methods.mjs'
import {audit,budget} from '../src/audit.js'
import {loo,wordKernel} from '../../src/loo.js'
import {level} from '../../src/level.js'
import {tokens} from '../../src/text.js'
const threads=6,here=p=>new URL(p,import.meta.url)
const set=questions.filter(q=>['tune','uq','ud'].includes(q.split)&&q.answers.length>=30)
// Embeddings are centred on the loaded answers; `scale` is how strongly the model may use them.
const meaning=[];for(const words of [0,1])for(const scale of [1,3,10])meaning.push({name:'meaning/'+words+'/'+scale,words,scale})
const lean=[];for(const mark of [0,.25,.5,.75,1])for(const length of [0,.5,1])if(mark||length)lean.push({name:'lean/'+mark+'/'+length,mark,length})
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const rank=v=>v.map((_,i)=>i).sort((a,b)=>v[b]-v[a])
function centred(texts,embeddings){
  const E=texts.map(t=>embeddings[t]),mu=E[0].map((_,k)=>mean(E.map(e=>e[k])))
  const C=E.map(e=>e.map((v,k)=>v-mu[k]))
  return C.map(a=>Float64Array.from(C,b=>a.reduce((s,v,k)=>s+v*b[k],0)))
}
// Same check as bench/extra.mjs: which unaltered answers land in the top fifth?
function flags(q){
  const all=q.answers.map(a=>({text:a.text,mark:+a.correct})),marks=all.map(a=>a.mark),n=all.length
  const lengths=all.map(a=>tokens(a.text).length),byLength=rank(lengths.map(x=>-x)),third=[]
  byLength.forEach((i,j)=>third[i]=Math.floor(3*j/n))
  const s=loo(all),out={}
  for(const [name,v] of [['loo',s],...lean.map(o=>[o.name,level(s,all,lengths,o)])])
    out[name]=rank(v).map((i,j)=>[third[i],marks[i],+(j<Math.round(.2*n))])
  return out
}
if(!isMainThread){
  const embeddings=JSON.parse(fs.readFileSync(here('embeddings.json'))),lr=read(new URL('../train/models.json',import.meta.url)).lr
  for(const q of set.filter((_,i)=>i%threads===workerData)){
    const texts=q.answers.map(a=>a.text),m=matrices(q,{lr}),E=centred(texts,embeddings),hits={},dump=[]
    const lengths=texts.map(t=>tokens(t).length)
    for(const {ids,answers,changed} of trials(q)){
      const add=(name,seen)=>{hits[name]=(hits[name]||0)+changed.filter(i=>seen.includes(i)).length}
      const top=(name,v)=>add(name,rank(v).slice(0,8))
      const word=ids.map(i=>Float64Array.from(ids,j=>m.word[i][j])),marks=answers.map(a=>a.mark)
      const s=loo(answers,word)
      top('loo',s)
      for(const o of lean)top(o.name,level(s,answers,ids.map(i=>lengths[i]),o))
      for(const o of meaning)
        top(o.name,loo(answers,ids.map((i,a)=>Float64Array.from(ids,(j,b)=>o.words*word[a][b]+o.scale*E[i][j])),undefined,60))
      for(const mix of [0,.5]){
        const {pairs}=audit(answers,(a,b)=>m.lr[ids[a]][ids[b]],{variant:'vote',power:4,shrink:.25,mix,prior:s})
        add('pair/'+mix,budget(pairs,answers.length))
      }
      dump.push({ids,marks,changed,p:s.map((x,i)=>+(marks[i]?1-x:x).toFixed(5))})
    }
    parentPort.postMessage({row:{id:q.id,split:q.split,changes:800,hits},flags:flags(q),trials:{id:q.id,split:q.split,texts,trials:dump}})
  }
  parentPort.close()
}else{
  const got=[]
  await Promise.all(Array.from({length:threads},(_,workerData)=>new Promise((resolve,reject)=>
    new Worker(here('audit.mjs'),{workerData}).on('message',d=>got.push(d)).on('error',reject).on('exit',resolve))))
  got.sort((a,b)=>a.row.id<b.row.id?-1:1)
  fs.writeFileSync(here('trials.json'),JSON.stringify(got.map(g=>g.trials)))
  const pick=held=>got.filter(g=>(g.row.split!=='tune')===held)
  const share=(name,held)=>pick(held).reduce((s,g)=>s+g.row.hits[name],0)/(800*pick(held).length)
  const gap=(name,held)=>{
    const f=pick(held).flatMap(g=>g.flags[name]),rate=test=>{const v=f.filter(test);return v.filter(x=>x[2]).length/v.length}
    const r={right:rate(x=>x[1]===1),wrong:rate(x=>x[1]===0),short:rate(x=>x[0]===0),long:rate(x=>x[0]===2)}
    return {...r,total:Math.abs(r.right-r.wrong)+Math.abs(r.long-r.short)}
  }
  const tune={},names=Object.keys(got[0].row.hits)
  for(const n of names)tune[n]={share:share(n,false),...(n==='loo'||n.startsWith('lean')?{gap:gap(n,false)}:{})}
  const bestMeaning=meaning.map(o=>o.name).sort((a,b)=>tune[b].share-tune[a].share)[0]
  const allowed=lean.map(o=>o.name).filter(n=>tune[n].share>=tune.loo.share-.01)
  const bestLean=allowed.sort((a,b)=>tune[a].gap.total-tune[b].gap.total)[0]??null
  console.table(Object.fromEntries(names.map(n=>[n,{share:tune[n].share,gap:tune[n].gap?.total}])))
  console.log({bestMeaning,bestLean})
  // Only the versions chosen on tune are scored on held-out questions.
  const heldOut={}
  for(const n of ['loo',bestMeaning,...(bestLean?[bestLean]:[]),'pair/0','pair/0.5'])
    heldOut[n]={share:share(n,true),...(tune[n].gap?{gap:gap(n,true)}:{})}
  const rows=pick(true).map(g=>({id:g.row.id,split:g.row.split,changes:800,hits:Object.fromEntries(Object.keys(heldOut).map(n=>[n,g.row.hits[n]]))}))
  save(new URL('../../results/round2-models.json',import.meta.url),{tune,chosen:{meaning:bestMeaning,lean:bestLean},heldOut,rows})
  console.log(JSON.stringify(heldOut,null,1))
}
