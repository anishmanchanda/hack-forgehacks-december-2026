import {wordKernel} from './loo.js'
// The two ways to compare answers. Settings were chosen on tuning questions only: see round three in the README.
// `lean` is how much of the average surprise for each mark, and of its trend with length, is taken off.
export const WORDS={iterations:25,lean:{mark:.75,length:.5}}
export const MEANING={iterations:60,lean:{mark:0,length:1},scale:10}
// Sentence embeddings are centred on the loaded answers, so what they all share doesn't count.
export function centred(embeddings){
  const n=embeddings.length,mean=Array.from(embeddings[0],(_,k)=>embeddings.reduce((s,e)=>s+e[k],0)/n)
  const rows=embeddings.map(e=>Float64Array.from(e,(v,k)=>v-mean[k]))
  return rows.map(a=>Float64Array.from(rows,b=>a.reduce((s,v,k)=>s+v*b[k],0)))
}
// Words alone, or words plus meaning when embeddings are given.
export function view(answers,embeddings,words=wordKernel(answers.map(a=>a.text))){
  if(!embeddings)return {...WORDS,kernel:words}
  const meaning=centred(embeddings)
  return {...MEANING,meaning,kernel:words.map((row,i)=>row.map((v,j)=>v+MEANING.scale*meaning[i][j]))}
}
