import {questions,read,save} from '../../bench/common.mjs'
import {matrices,exact} from './methods.mjs'
import {content} from '../../src/text.js'
const {threshold}=read('results/curve.json'),P=read('model/pair.json')
const sorted=t=>content(t).sort().join(' ')
const counts={both:0,exactOnly:0,sortedOnly:0,neither:0},pairs=[]
for(const q of questions.filter(q=>['uq','ud'].includes(q.split))){
  const M=matrices(q,{P}).P
  q.answers.forEach((a,i)=>q.answers.slice(0,i).forEach((b,j)=>{
    const similarity=M[i][j]
    if(a.correct===b.correct||threshold===null||similarity<threshold)return
    const literal=exact(a.text)===exact(b.text),bag=sorted(a.text)===sorted(b.text)
    counts[literal?(bag?'both':'exactOnly'):(bag?'sortedOnly':'neither')]++
    pairs.push({question:q.id,a,b,similarity,exact:literal,sorted:bag})
  }))
}
save('../results/finds.json',{threshold,counts,pairs:pairs.sort((a,b)=>b.similarity-a.similarity)})
console.log(counts)
