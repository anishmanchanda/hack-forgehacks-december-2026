import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {questions,rng,sample,save} from './common.mjs'
import {loo,wordKernel} from '../src/loo.js'
import {level} from '../src/level.js'
import {tokens} from '../src/text.js'

const unseen=questions.filter(q=>['ud','uq'].includes(q.split))
const budgets=[2,4,6,8,10,12,16,20], changes=[1,2,4,6,8], sizes=[15,20,30,40,60,100]
const methods=['shipped','rare','random']
const seed=id=>[...id].reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0),921)
const rank=s=>s.map((_,i)=>i).sort((a,b)=>s[b]-s[a])
function measure(q){
  const all=q.answers.map(a=>({text:a.text,mark:+a.correct}))
  const K=wordKernel(all.map(a=>a.text))
  const scores=level(loo(all,K),all), order=rank(scores)
  const identical=[]
  for(const [text,ids] of Object.entries(Object.groupBy(order,i=>all[i].text.trim().toLowerCase().replace(/\s+/g,' ')))){
    if(new Set(ids.map(i=>all[i].mark)).size<2)continue
    const best=order.indexOf(ids[0])+1
    identical.push({question:q.id,text,members:ids.map(i=>q.answers[i].id),best,n:all.length,percentile:100*best/all.length})
  }
  const lengths=all.map(a=>tokens(a.text).length)
  const byLength=rank(lengths.map(x=>-x))
  const flags=order.map((i,j)=>[Math.floor(3*byLength.indexOf(i)/all.length),all[i].mark,j<Math.round(.2*all.length)])
  const stats={},direction=[[0,0],[0,0]]
  function trials(n,k,reads,key){
    const random=rng(seed(q.id))
    for(const b of reads)stats[key(b)]=[0,0,0]
    for(let t=0;t<100;t++){
      const ids=sample(all.length,n,random),changed=sample(n,k,random)
      const answers=ids.map(i=>({...all[i]}))
      for(const i of changed)answers[i].mark^=1
      const ones=answers.reduce((s,a)=>s+a.mark,0)
      const orders=[rank(level(loo(answers),answers)),
        rank(answers.map(a=>a.mark?n-ones:ones)),answers.map((_,i)=>i)]
      orders.forEach((o,m)=>{
        for(const i of changed){
          const pos=o.indexOf(i)
          if(m===0&&n>=30&&k===4&&reads.includes(8)){
            const d=direction[answers[i].mark]
            d[1]++
            if(pos<8)d[0]++
          }
          for(const b of reads)if(pos<b)stats[key(b)][m]++
        }
      })
    }
    for(const b of reads)stats[key(b)]=stats[key(b)].map(x=>x/(100*k))
  }
  for(const k of changes)trials(Math.min(40,all.length),k,k===4?budgets:[8],b=>k===4?'b'+b:'k'+k)
  for(const n of sizes)if(n<=all.length&&n!==40)trials(n,Math.round(n*.1),[Math.round(n*.2)],()=> 's'+n)
  if(all.length>=40)stats.s40=stats.b8
  stats.k4=stats.b8
  return {stats,flags,identical,direction}
}
if(!isMainThread){
  parentPort.postMessage(unseen.filter((_,i)=>i%6===workerData).map(measure))
}else{
  const rows=(await Promise.all(Array.from({length:6},(_,workerData)=>new Promise((resolve,reject)=>{
    new Worker(new URL(import.meta.url),{workerData}).on('message',resolve).on('error',reject)
  })))).flat()
  function summary(key){
    const data=rows.map(r=>r.stats[key]).filter(Boolean),n=data.length
    const out={questions:n}
    methods.forEach((m,i)=>{
      const rand=rng(4837)
      const samples=Array.from({length:10000},()=>{
        let sum=0
        for(let j=0;j<n;j++)sum+=data[Math.floor(rand()*n)][i]
        return sum/n
      }).sort((a,b)=>a-b)
      out[m]={share:data.reduce((s,x)=>s+x[i],0)/n,ci:[samples[249],samples[9749]]}
    })
    return out
  }
  const flags=rows.flatMap(r=>r.flags),total=flags.filter(x=>x[2]).length
  const flagged={}
  ;['short','middle','long','wrong','right'].forEach((name,i)=>{
    const group=flags.filter(x=>i<3?x[0]===i:x[1]===i-3),count=group.filter(x=>x[2]).length
    flagged[name]={count,n:group.length,share:count/total,rate:count/group.length}
  })
  const found=m=>rows.reduce((s,r)=>s+r.direction[m][0],0)/rows.reduce((s,r)=>s+r.direction[m][1],0)
  const result={direction:{rightMarkedWrong:found(0),wrongMarkedRight:found(1)},
    definitions:{splits:['uq','ud'],trialsPerQuestion:100,seed:'LCG in common.mjs, hash question id from 921, reset per setting. Partial Fisher-Yates answers then flips without replacement. Sample order breaks ties and gives random ranking.',
      scoring:'Mean fraction of flipped marks recovered. Word weights come from the loaded rows only, exactly as on the page (the audit used all answers to the question). Surprise is levelled by mark and length as in src/level.js. Rare sorts by ascending observed class frequency. 95% percentile intervals over 10000 whole-question resamples, seed 4837.',
      budget:'4 flips, 40 answers (all if fewer)',changed:'8 reads, 40 answers (all if fewer)',size:'Only complete sets, round 10% flips and 20% reads',
      exploratory:'Full unaltered questions. Exact ignores case and whitespace. Percentile = 100 * best one-based rank / n, lower first. Top rounded 20% per question. Token length thirds within question, input order breaks ties. Share among flags, rate within group.'},
    budget:budgets.map(read=>({read,...summary('b'+read)})),changed:changes.map(k=>({k,...summary('k'+k)})),
    size:sizes.map(n=>({n,...summary('s'+n)})),identical:rows.flatMap(r=>r.identical),flagged}
  save('results/extra.json',result)
  for(const key of ['budget','changed','size'])console.table(result[key].map(r=>({...r,...Object.fromEntries(methods.map(m=>[m,r[m].share]))})))
  console.log(result.identical,flagged)
}
