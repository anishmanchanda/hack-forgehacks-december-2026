import {rng,sample} from '../../bench/common.mjs'
export function* trials(q){
  const rand=rng([...q.id].reduce((s,c)=>Math.imul(s,31)+c.charCodeAt(0),921))
  const n=Math.min(40,q.answers.length)
  if(n<30)return
  for(let i=0;i<200;i++){
    const ids=sample(q.answers.length,n,rand),changed=sample(n,4,rand)
    const answers=ids.map((j,k)=>({text:q.answers[j].text,mark:Number(q.answers[j].correct)^Number(changed.includes(k))}))
    yield {ids,answers,changed}
  }
}
