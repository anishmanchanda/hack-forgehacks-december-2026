import {tokens} from './text.js'
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
// The raw surprise is higher for the rarer mark and for long answers. Take off part of the average
// for each mark and part of the trend with length. Strengths were chosen on tuning questions only:
// see the round-two test plan. Tested with two marks, so finer scales keep the raw surprise.
export function level(scores,answers,lengths=answers.map(a=>tokens(a.text).length),strength={mark:.75,length:.5}){
  const marks=[...new Set(answers.map(a=>a.mark))]
  if(marks.length!==2)return scores.slice()
  const average=new Map(marks.map(m=>[m,mean(scores.filter((_,i)=>answers[i].mark===m))]))
  const x=lengths.map(n=>Math.log(1+n)),mx=mean(x),ms=mean(scores)
  const slope=x.reduce((s,v,i)=>s+(v-mx)*(scores[i]-ms),0)/(x.reduce((s,v)=>s+(v-mx)**2,0)||1)
  return scores.map((s,i)=>s-strength.mark*average.get(answers[i].mark)-strength.length*slope*(x[i]-mx))
}
