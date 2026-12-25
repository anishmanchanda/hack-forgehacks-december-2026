import {loo} from './loo.js'
import {view,MEANING} from './meaning.js'
import {level} from './level.js'
import {tokens,vectors,cosine,words} from './text.js'

export function missing(answers){
  const counts=new Map()
  for(const {mark} of answers)counts.set(mark,(counts.get(mark)||0)+1)
  if(counts.size===1)return 'All marks are the same, so there is nothing to learn from'
  if(answers.length<12)return 'Add at least 12 answers to one question.'
  if(answers.length>300)return 'Use at most 300 answers.'
  if(answers.length-Math.max(...counts.values())<3)
    return [...counts.keys()].every(m=>m===0||m===1)?
      'Include at least 3 right and 3 wrong marks.':'Include at least 3 marks different from the most common mark.'
}

// Track source offsets through lowercasing and the extra space in "n’t" → " not".
function spans(text){
  let lower='',offset=0
  const source=[]
  for(const c of text){
    lower+=c.toLowerCase()
    while(source.length<lower.length)source.push(offset)
    offset+=c.length
  }
  source.push(offset)
  let added=0
  const expanded=lower.replace(/n['’]t\b/g,(_,i)=>{
    const at=i+added
    source.splice(at,0,source[at])
    added++
    return ' not'
  })
  return Array.from(expanded.matchAll(words),m=>{
    const start=source[m.index],end=source[m.index+m[0].length]
    return {start,end,word:text.slice(start,end)}
  })
}
export function analyse(answers,embeddings){
  const error=missing(answers)
  if(error)throw new Error(error)
  const docs=answers.map(a=>tokens(a.text)),{rows}=vectors(docs)
  const {kernel,meaning,iterations,lean}=view(answers,embeddings,rows.map(x=>Float64Array.from(rows,y=>cosine(x,y))))
  // Closeness of two answers: shared words, or meaning once it is loaded.
  const near=(i,j)=>meaning?meaning[i][j]/(Math.sqrt(meaning[i][i]*meaning[j][j])||1):kernel[i][j]
  const result=[]
  const suspicion=loo(answers,kernel,(i,expected,intercept,alpha)=>{
    const weights=new Map(),counts=new Map()
    let twin=null,same=null
    for(const token of docs[i])counts.set(token,(counts.get(token)||0)+1)
    for(const [token,x] of rows[i]){
      let w=0
      for(let j=0;j<rows.length;j++)w+=alpha[j]*(rows[j].get(token)||0)
      weights.set(token,x*w/counts.get(token))
    }
    answers.forEach((_,index)=>{
      const similarity=near(i,index)
      if(i===index||similarity<.2)return
      if(answers[index].mark===answers[i].mark){
        if(!same||similarity>same.similarity)same={index,similarity}
      }else if(!twin||similarity>twin.similarity)twin={index,similarity}
    })
    const contributions=spans(answers[i].text).map((span,k)=>{
      const token=docs[i][k]
      return {...span,token,value:weights.get(token)}
    })
    const fromMeaning=meaning?MEANING.scale*meaning[i].reduce((s,v,j)=>s+v*alpha[j],0):0
    result.push({index:i,expected,intercept,contributions,fromMeaning,twin,same})
  },iterations)
  const priority=level(suspicion,answers,docs.map(d=>d.length),lean)
  return result.map((r,i)=>({...r,suspicion:suspicion[i],priority:priority[i]}))
}
