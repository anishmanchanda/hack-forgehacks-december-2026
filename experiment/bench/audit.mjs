import {read,save,questions,rng} from '../../bench/common.mjs'
import {trials} from './trials.mjs'
import {matrices} from './methods.mjs'
import {audit,budget} from '../src/audit.js'
import {loo} from '../../src/loo.js'
const models=read('train/models.json')
const rivals=['random','rare','loo','exact','word','char']
const variants=[{variant:'pair'},{variant:'vote',power:4,shrink:.25}]
const configs=[]
for(const name of ['exact','word','char',...Object.keys(models)])
  for(const opt of variants)for(const mix of (models[name]?[0,.5]:[0]))
    configs.push({name,...opt,mix})
const key=c=>[c.name,c.variant,c.mix].join('/')
const empty=()=>({hits:0,changes:0,down:0,up:0,downHits:0,upHits:0,reads:0,trials:0})
function run(splits,options){
  const rows=[]
  for(const q of questions.filter(q=>splits.includes(q.split)&&q.answers.length>=30)){
    const m=matrices(q,Object.fromEntries(options.filter(o=>models[o.name]).map(o=>[o.name,models[o.name]])))
    const stats={}
    for(const {ids,answers,changed} of trials(q)){
      function add(name,seen){
        const s=stats[name]??=empty()
        s.reads+=seen.length;s.trials++
        for(const i of changed){
          const dir=answers[i].mark?'up':'down'
          s[dir]++;s.changes++
          if(seen.includes(i)){s[dir+'Hits']++;s.hits++}
        }
      }
      const order=answers.map((_,i)=>i)
      add('random',order.slice(0,8))
      const ones=answers.reduce((s,x)=>s+x.mark,0)
      const top=v=>order.slice().sort((a,b)=>v[b]-v[a]).slice(0,8)
      add('rare',top(answers.map(a=>a.mark?answers.length-ones:ones)))
      const prior=loo(answers,ids.map(i=>ids.map(j=>m.word[i][j])))
      add('loo',top(prior))
      for(const opt of options){
        const M=m[opt.name]
        const {pairs}=audit(answers,(a,b)=>M[ids[a]][ids[b]],{...opt,prior})
        add(key(opt),budget(pairs,answers.length))
      }
    }
    rows.push({id:q.id,split:q.split,stats})
  }
  return rows
}
function summary(rows,k){
  const t=empty()
  for(const r of rows)for(const f in t)t[f]+=r.stats[k][f]
  return {...t,share:t.hits/t.changes,'1->0':t.downHits/t.down,'0->1':t.upHits/t.up,meanRead:t.reads/t.trials}
}
const tuneRows=run(['tune'],configs)
const tune=Object.fromEntries(Object.keys(tuneRows[0].stats).map(k=>[k,summary(tuneRows,k)]))
const best=opts=>opts.sort((a,b)=>tune[key(b)].hits-tune[key(a)].hits)[0]
const selected=Object.fromEntries(rivals.slice(3).map(n=>[n,best(configs.filter(c=>c.name===n))]))
const ours=best(configs.filter(c=>models[c.name]))
selected.ours=ours
const {parity,...model}=models[ours.name]
save('model/pair.json',model)
save('test/parity.json',parity)
console.log(selected)
console.table(Object.fromEntries(Object.entries(tune).map(([k,v])=>[k,v.share])))
const observations=[]
for(const q of questions.filter(q=>q.split==='tune')){
  const M=matrices(q,{P:model}).P
  q.answers.forEach((a,i)=>q.answers.slice(0,i).forEach((b,j)=>{
    if(a.correct||b.correct)observations.push([M[i][j],+(a.correct&&b.correct)])
  }))
}
observations.sort((a,b)=>b[0]-a[0])
let hits=0,threshold=null
const curve=[]
observations.forEach(([s,y],i)=>{
  hits+=y
  if(s===observations[i+1]?.[0])return
  const precision=hits/(i+1)
  curve.push([s,i+1,precision])
  if(precision>=.9)threshold=s
})
save('results/curve.json',{columns:['minimum','pairs','precision'],threshold,curve})
console.log({threshold})
if(process.argv.includes('--tune-only'))process.exit()
const rows=run(['uq','ud'],Object.values(selected))
const names=[...rivals,'ours'],label=n=>selected[n]?key(selected[n]):n
const results={}
for(const n of names){
  const k=label(n)
  results[n]={overall:summary(rows,k)}
  for(const s of ['uq','ud'])results[n][s]=summary(rows.filter(r=>r.split===s),k)
}
const share=n=>results[n].overall.share
const strongest=rivals.slice().sort((a,b)=>share(b)-share(a))[0]
const gains={}
for(const n of rivals){
  const rand=rng(4837),samples=[]
  for(let i=0;i<10000;i++){
    let x=0,y=0
    for(let j=0;j<rows.length;j++){
      const s=rows[Math.floor(rand()*rows.length)].stats
      x+=s[label('ours')].hits;y+=s[label(n)].hits
    }
    samples.push(x/y-1)
  }
  samples.sort((a,b)=>a-b)
  gains[n]={relative:share('ours')/share(n)-1,ci:[samples[249],samples[9749]]}
}
const conditions={gain:share('ours')>=1.1*share(strongest),ci:gains[strongest].ci[0]>0,double:share('ours')>=2*share('random')}
const winner=share('ours')>=share(strongest)?'ours':strongest
const decision={strongest,conditions,pass:Object.values(conditions).every(Boolean),winner,
  ship:share(winner)>=1.5*share('random')?winner:null}
const balance=questions.map(q=>({id:q.id,split:q.split,n:q.answers.length,correct:q.answers.filter(a=>a.correct).length}))
save('../results/audit.json',{tune,selected,threshold,results,gains,decision,balance,rows,tuneRows})
save('model/ranking.json',{...decision,selected,threshold})
console.table(Object.fromEntries(names.map(n=>[n,{share:share(n),uq:results[n].uq.share,ud:results[n].ud.share}])))
console.log(gains,decision)
