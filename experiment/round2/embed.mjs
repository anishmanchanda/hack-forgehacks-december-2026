// Embed every tune and held-out answer once, in 4 processes. Writes embeddings.json (not committed).
import {fork} from 'node:child_process'
import fs from 'node:fs'
import {questions} from '../../bench/common.mjs'
const parts=4,shard=process.argv[2],file=p=>new URL('embeddings'+p+'.json',import.meta.url)
const texts=[...new Set(questions.filter(q=>['tune','uq','ud'].includes(q.split)).flatMap(q=>q.answers.map(a=>a.text)))]
if(shard===undefined){
  await Promise.all(Array.from({length:parts},(_,i)=>new Promise((resolve,reject)=>
    fork(new URL(import.meta.url),[i]).on('exit',code=>code?reject(Error('shard '+i)):resolve()))))
  const out={}
  for(let i=0;i<parts;i++){Object.assign(out,JSON.parse(fs.readFileSync(file(i))));fs.unlinkSync(file(i))}
  fs.writeFileSync(file(''),JSON.stringify(out))
  console.log(Object.keys(out).length,'answers embedded')
}else{
  const {initModel}=await import('@energetic-ai/embeddings'),{modelSource}=await import('@energetic-ai/model-embeddings-en')
  const model=await initModel(modelSource),out={},mine=texts.filter((_,i)=>i%parts===+shard)
  for(let i=0;i<mine.length;i+=32){
    const batch=mine.slice(i,i+32),e=await model.embed(batch.map(t=>t||' '))
    batch.forEach((t,j)=>{out[t]=Array.from(e[j],x=>+x.toFixed(5))})
  }
  fs.writeFileSync(file(shard),JSON.stringify(out))
}
