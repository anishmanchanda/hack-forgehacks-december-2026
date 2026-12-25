import {read,save} from '../../bench/common.mjs'
import {matrices} from './methods.mjs'
const P=read('model/pair.json'),pairs=[]
const materials=['water','salt','copper','oxygen','iron','carbon','sand','sugar','nitrogen','helium']
const actions=['absorbs','heats','cools','contains','releases']
for(const [i,x] of materials.entries())for(const [j,v] of actions.entries()){
  const y=materials[(i+j+1)%10],n=i+j+2
  const a='The '+x+' sample '+v+' the '+y+' sample.'
  const add=(kind,a,b)=>pairs.push({kind,a,b,same:kind==='paraphrase'})
  add('paraphrase',a,'The sample of '+x+' '+v+' the sample of '+y+'.')
  add('negation',a,'The '+x+' sample does not '+v.slice(0,-1)+' the '+y+' sample.')
  add('roles',a,'The '+y+' sample '+v+' the '+x+' sample.')
  add('numbers','The '+x+' sample weighs '+n+' grams.','The '+x+' sample weighs '+(n+1)+' grams.')
}
const M=matrices({answers:pairs.flatMap(({a,b})=>[{text:a},{text:b}]),text:''},{P})
const results={}
for(const [name,m] of Object.entries(M)){
  const scores=pairs.map((p,i)=>m[2*i][2*i+1])
  scores.forEach((s,i)=>(pairs[i].scores??={})[name]=s)
  const levels=[...new Set(scores),1.000001]
  results[name]=levels.map(threshold=>{
    const correct={paraphrase:0,negation:0,roles:0,numbers:0}
    pairs.forEach((p,i)=>{if((scores[i]>=threshold)===p.same)correct[p.kind]++})
    return {threshold,accuracy:Object.values(correct).reduce((a,b)=>a+b)/pairs.length,correct}
  }).sort((a,b)=>b.accuracy-a.accuracy)[0]
}
save('results/traps.json',{note:'Template unit check only. Thresholds optimized here. No generalisation claim. H uses P for pair similarity. Random, rare and LOO have no pair similarity on unmarked texts. Constant different scores 75%.',results,pairs})
console.log(results)
