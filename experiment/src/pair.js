import {tokens,content,grams,vectors,cosine} from '../../src/text.js'
const neg=new Set(tokens('not no never none without neither cannot nothing nor lack lacks'))
const opposites='more less up down increase decrease hot cold left right open closed contract relax before after same different high low faster slower bigger smaller positive negative gain lose rise fall higher lower attract repel expands shrinks warmer cooler larger smaller true false'.match(/\w+ \w+/g).map(tokens)
export function context(texts,question=''){
  const docs=texts.map(content), {df,idf}=vectors(docs), chars=vectors(texts.map(grams)).rows
  const prompt=new Set(tokens(question)), cache=new Map()
  texts.forEach((t,i)=>{
    const w=docs[i], weights=w.map(idf)
    cache.set(t,{w,weights,total:weights.reduce((a,b)=>a+b,0),set:new Set(w),char:chars[i],
      neg:w.filter(x=>neg.has(x)).length,num:w.filter(x=>/\d/.test(x)).sort().join('|'),
      extra:w.filter(x=>!prompt.has(x)).length})
  })
  return {df,prompt,cache}
}
// One insertion, deletion, substitution or adjacent transposition.
function near(a,b){
  if(a.length>b.length)return near(b,a)
  if(a.length<4||b.length-a.length>1||/\d/.test(a+b))return false
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  if(a.length<b.length)return a.slice(i)===b.slice(i+1)
  return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
export function features(a,b,c){
  if(a>b)return features(b,a,c)
  const x=c.cache.get(a),y=c.cache.get(b), pos=[],used=new Set()
  let l=x.total,r=y.total,extra=0,inv=0,count=0
  for(const fuzzy of [false,true])for(let i=0;i<x.w.length;i++){
    if(pos[i]!=null)continue
    const w=x.w[i]
    for(let j=0;j<y.w.length;j++){
      if(used.has(j)||!(fuzzy?near(w,y.w[j]):w===y.w[j]))continue
      pos[i]=j;used.add(j);count++
      const f=fuzzy?.8:1
      l-=f*x.weights[i];r-=f*y.weights[j]
      if(!c.prompt.has(w)&&!c.prompt.has(y.w[j]))extra+=f
      break
    }
  }
  for(let i=0;i<pos.length;i++)for(let j=0;j<i;j++)if(pos[j]>pos[i])inv++
  const total=x.total+y.total||1
  return [(x.total+y.total-l-r)/total,Math.min(l,r),Math.max(l,r),2*extra/(x.extra+y.extra||1),
    +(x.neg!==y.neg),+!!inv,2*inv/(count*(count-1)||1),+(x.num!==y.num),
    +opposites.some(([p,q])=> (Number(x.set.has(p))-Number(x.set.has(q)))*(Number(y.set.has(p))-Number(y.set.has(q)))<0),
    Math.min(x.w.length,y.w.length)/(Math.max(x.w.length,y.w.length)||1),cosine(x.char,y.char),+(a===b)]
}
export function score(f,m){
  let h=f.map((x,i)=>(x-m.mean[i])/m.scale[i])
  for(const {weights,bias} of m.layers){
    h=weights.map((row,j)=>{
      let s=bias[j]
      for(let i=0;i<h.length;i++)s+=row[i]*h[i]
      return weights.length===1?s:Math.max(0,s)
    })
  }
  return 1/(1+Math.exp(-m.slope*h[0]-m.offset))
}
