import fs from 'node:fs'
export const read=p=>JSON.parse(fs.readFileSync(p))
export const save=(p,d)=>fs.writeFileSync(p,JSON.stringify(d))
export const {questions}=read(new URL('../data/answers.json',import.meta.url))
export function rng(s){
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
export function sample(n,k,rand){
  const a=Array.from({length:n},(_,i)=>i)
  for(let i=0;i<k;i++){
    const j=i+Math.floor(rand()*(n-i))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a.slice(0,k)
}
