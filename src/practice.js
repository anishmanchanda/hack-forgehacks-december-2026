import {level} from './level.js'
import {loo} from './loo.js'
import {view} from './meaning.js'
export const slipCount=n=>Math.max(1,Math.round(n/10))
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export function slips(answers,rand){
  const copy=answers.map(a=>({...a})),marks=copy.map(a=>a.mark)
  const low=Math.min(...marks),high=Math.max(...marks)
  const order=copy.map((_,i)=>i)
  for(let i=0;i<order.length;i++){
    const j=i+Math.floor(rand()*(order.length-i))
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  const changed=order.slice(0,slipCount(copy.length))
  for(const i of changed)copy[i].mark=copy[i].mark===low?high:low
  return {copy,changed}
}
export function practice(answers,budget,rand,{kernel,iterations,lean}=view(answers)){
  const {copy,changed}=slips(answers,rand)
  const scores=level(loo(copy,kernel,undefined,iterations),copy,undefined,lean)
  const counts=new Map()
  for(const {mark} of copy)counts.set(mark,(counts.get(mark)||0)+1)
  const order=copy.map((_,i)=>i)
  const list=order.slice().sort((a,b)=>scores[b]-scores[a]).slice(0,budget)
  const rare=order.sort((a,b)=>counts.get(copy[a].mark)-counts.get(copy[b].mark)).slice(0,budget)
  const hits=top=>changed.filter(i=>top.includes(i)).length
  return {copy,changed,list,caught:hits(list),rare:hits(rare)}
}
