import {questions,rng,sample,save} from '../../bench/common.mjs'
import {context,features} from '../src/pair.js'
const rand=rng(815),rows=[]
for(const q of questions.filter(q=>['fit','tune','beetle'].includes(q.split))){
  const a=q.answers,c=context(a.map(x=>x.text),q.text),pairs=[]
  a.forEach((x,i)=>{for(const y of a.slice(0,i))if(x.correct||y.correct)pairs.push([x,y])})
  const n=Math.min(600,pairs.length)
  for(const i of sample(pairs.length,n,rand)){
    const [x,y]=pairs[i]
    rows.push([q.split,1/n,+(x.correct&&y.correct),...features(x.text,y.text,c)])
  }
}
save('train/features.json',rows)
