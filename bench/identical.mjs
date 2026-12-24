// How often did word-for-word identical answers to one question get both a right and a wrong mark?
import {questions,save} from './common.mjs'
const key=t=>t.toLowerCase().replace(/[^a-z0-9 ]/g,' ').trim().replace(/\s+/g,' ')
const groups=questions.filter(q=>q.split!=='beetle').flatMap(q=>Object.values(Object.groupBy(q.answers.filter(a=>key(a.text)),a=>key(a.text)))
  .filter(g=>g.length>1).map(g=>({question:q.id,text:g[0].text,right:g.filter(a=>a.correct).length,wrong:g.filter(a=>!a.correct).length})))
const both=groups.filter(g=>g.right&&g.wrong)
save('results/identical.json',{questions:questions.filter(q=>q.split!=='beetle').length,groups:groups.length,bothMarks:both.length,examples:both})
console.log(groups.length,both.length)
