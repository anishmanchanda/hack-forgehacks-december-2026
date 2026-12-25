// Round three, scored exactly as the page works: only the loaded rows are used. Rules in README.md.
// Run ../round2/embed.mjs first. `tune` prints the choices; `held-out` scores them and saves the result.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import fs from 'node:fs'
import {questions,save,rng} from '../../bench/common.mjs'
import {trials} from '../bench/trials.mjs'
import {loo} from '../../src/loo.js'
import {level} from '../../src/level.js'
import {tokens} from '../../src/text.js'
import {view,WORDS,MEANING} from '../../src/meaning.js'
import {strength,CUTS,LABELS} from '../../src/strength.js'
// How well do the other marks tell right from wrong in this set? The chance that a random answer marked right
// gets a higher prediction than a random answer marked wrong: 0.5 is no better than guessing.
const ENOUGH=.75
function signal(marks,suspicion){
  const up=[],down=[]
  marks.forEach((m,i)=>m?up.push(1-suspicion[i]):down.push(suspicion[i]))
  let wins=0
  for(const a of up)for(const b of down)wins+=a>b?1:a===b?.5:0
  return wins/(up.length*down.length)
}
const threads=6,kinds=['words','meaning'],here=p=>new URL(p,import.meta.url)
const lean=[];for(const mark of [0,.25,.5,.75,1])for(const length of [0,.5,1])lean.push({name:mark+'/'+length,mark,length})
const shipped={words:WORDS,meaning:MEANING},name=kind=>kind+'/'+shipped[kind].lean.mark+'/'+shipped[kind].lean.length
const rank=v=>v.map((_,i)=>i).sort((a,b)=>v[b]-v[a])
const held=process.argv[2]==='held-out'||workerData?.held
const set=questions.filter(q=>(held?['uq','ud']:['tune']).includes(q.split)&&q.answers.length>=30)
if(!isMainThread){
  const embeddings=JSON.parse(fs.readFileSync(here('../round2/embeddings.json')))
  set.forEach((q,at)=>{
    if(at%threads!==workerData.part)return
    const out={id:q.id,hits:{},rows:{words:[],meaning:[]},flags:{}}
    const lengths=q.answers.map(a=>tokens(a.text).length)
    const run=(answers,E)=>Object.fromEntries(kinds.map(kind=>{
      const v=view(answers,kind==='meaning'?E:null)
      return [kind,loo(answers,v.kernel,undefined,v.iterations)]
    }))
    for(const {ids,answers,changed} of trials(q)){
      const s=run(answers,ids.map(i=>embeddings[q.answers[i].text])),L=ids.map(i=>lengths[i]),marks=answers.map(a=>a.mark)
      for(const kind of kinds)for(const o of lean){
        const top=rank(level(s[kind],answers,L,o)).slice(0,8),key=kind+'/'+o.name
        out.hits[key]=(out.hits[key]||0)+changed.filter(i=>top.includes(i)).length
        // Kept for the strength bands: how surprising each suggestion was, and whether it was a slip.
        if(key===name(kind))out.rows[kind].push({signal:signal(marks,s[kind]),top:top.map(i=>[+s[kind][i].toFixed(4),+changed.includes(i)])})
      }
    }
    const all=q.answers.map(a=>({text:a.text,mark:+a.correct})),s=run(all,all.map(a=>embeddings[a.text])),n=all.length,third=[]
    rank(lengths.map(x=>-x)).forEach((i,j)=>third[i]=Math.floor(3*j/n))
    for(const kind of kinds)for(const o of lean)
      out.flags[kind+'/'+o.name]=rank(level(s[kind],all,lengths,o)).map((i,j)=>[third[i],all[i].mark,+(j<Math.round(.2*n))])
    parentPort.postMessage(out)
  })
  parentPort.close()
}else{
  const got=[]
  await Promise.all(Array.from({length:threads},(_,part)=>new Promise((resolve,reject)=>
    new Worker(here('audit.mjs'),{workerData:{part,held}}).on('message',d=>got.push(d)).on('error',reject).on('exit',resolve))))
  got.sort((a,b)=>a.id<b.id?-1:1)
  const n=got.length,mean=v=>v.reduce((a,b)=>a+b,0)/v.length
  const draws=(()=>{const r=rng(4837);return Array.from({length:10000},()=>got.map(()=>Math.floor(r()*n)))})()
  const range=f=>{const s=draws.map(f).sort((a,b)=>a-b);return [s[249],s[9749]]}
  const each=key=>got.map(g=>g.hits[key]/800)
  const gap=key=>{
    const f=got.flatMap(g=>g.flags[key]),rate=test=>mean(f.filter(test).map(x=>x[2]))
    const r={right:rate(x=>x[1]===1),wrong:rate(x=>x[1]===0),short:rate(x=>x[0]===0),long:rate(x=>x[0]===2)}
    return {...r,total:Math.abs(r.right-r.wrong)+Math.abs(r.long-r.short)}
  }
  const bands=kind=>{
    const tops=got.flatMap(g=>g.rows[kind]).flatMap(t=>t.top)
    return LABELS.map((label,k)=>{
      const v=tops.filter(([s])=>strength(s,kind)===k)
      return {label,suggested:v.length,switched:v.filter(x=>x[1]).length,rate:mean(v.map(x=>x[1]))}
    })
  }
  const signals=kind=>[false,true].map(enough=>{
    const v=got.flatMap(g=>g.rows[kind]).filter(t=>(t.signal>=ENOUGH)===enough)
    return {enough,sets:v.length,share:mean(v.map(t=>t.top.filter(x=>x[1]).length/4))}
  })
  if(!held){
    // Per kind: at most 1 point below the version without a correction, then the smallest total gap.
    for(const kind of kinds){
      const table=lean.map(o=>({lean:o.name,share:mean(each(kind+'/'+o.name)),gap:gap(kind+'/'+o.name).total}))
      const best=table.filter(r=>r.share>=table[0].share-.01).sort((a,b)=>a.gap-b.gap)[0]
      console.log(kind);console.table(table)
      console.log('chosen',best.lean,'in use',name(kind))
      console.table(bands(kind));console.table(signals(kind))
    }
  }else{
    const out={questions:n,trials:200,cuts:CUTS,enough:ENOUGH}
    for(const kind of kinds){
      const v=each(name(kind))
      out[kind]={share:mean(v),ci:range(d=>mean(d.map(i=>v[i]))),gap:gap(name(kind)),bands:bands(kind),signal:signals(kind)}
    }
    const a=each(name('meaning')),b=each(name('words')),pick=(v,d)=>mean(d.map(i=>v[i]))
    out.gain={points:mean(a)-mean(b),ci:range(d=>pick(a,d)-pick(b,d))}
    save(new URL('../../results/round3.json',import.meta.url),out)
    console.log(JSON.stringify(out,null,1))
  }
}
