// Real disagreements, nothing switched: the groups of identical answers that got both marks (results/identical.json).
// Where does Mark Twice put the best-placed copy, against a random order of the same answers?
import {questions,read,save} from './common.mjs'
import {analyse} from '../src/model.js'
const key=t=>t.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().replace(/\s+/g,' ')
const cases=read('results/identical.json').examples.map(({question,text})=>{
  const q=questions.find(q=>q.id===question),answers=q.answers.map(a=>({text:a.text,mark:+a.correct})),n=answers.length
  const order=analyse(answers).sort((a,b)=>b.priority-a.priority).map(r=>r.index)
  const at=order.flatMap((i,j)=>key(answers[i].text)===key(text)?[j]:[]),read=Math.round(n/5)
  // Chance that at least one of the copies lands in the first fifth of a random order.
  let miss=1
  for(let c=0;c<at.length;c++)miss*=(n-read-c)/(n-c)
  return {question,split:q.split,text,answers:n,copies:at.length,read,best:at[0]+1,suggested:at[0]<read,chance:1-miss}
})
const out={cases,suggested:cases.filter(c=>c.suggested).length,expectedAtRandom:cases.reduce((s,c)=>s+c.chance,0)}
save('results/conflicts.json',out)
console.table(cases);console.log(out.suggested,'of',cases.length,'suggested;',out.expectedAtRandom.toFixed(1),'expected at random')
