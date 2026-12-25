// Join both rounds of the held-out audit into the one file the page and README quote.
import {read,save,rng} from './common.mjs'
const audit=read('results/audit.json'),models=read('results/round2-models.json'),clean=read('results/round2-cleanlab.json')
const ids=audit.rows.map(r=>r.id),byId=rows=>Object.fromEntries(rows.map(r=>[r.id,r]))
const one=byId(audit.rows),two=byId(models.rows),three=byId(clean.rows),{meaning,lean}=models.chosen
const first=key=>ids.map(id=>one[id].stats[key].hits/800),second=key=>ids.map(id=>two[id].hits[key]/800)
const option=n=>{const o=audit.selected[n];return [o.name,o.variant,o.mix].join('/')}
const list=[['random','Random',first('random')],['exact','Exact match',first(option('exact'))],['word','Word overlap',first(option('word'))],
  ['rare','Rarer mark',first('rare')],['pair','Trained pair model alone',second('pair/0')],['blend','Pair model, blended',second('pair/0.5')],
  ['cleanlab','cleanlab, standard recipe',ids.map(id=>three[id].hits/800)],['first','Mark Twice, first version',second('loo')],
  ['shipped','Mark Twice',second(lean)],['meaning','With sentence meaning, round two',second(meaning)]]
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
const draws=(()=>{const r=rng(4837);return Array.from({length:10000},()=>ids.map(()=>Math.floor(r()*ids.length)))})()
const range=f=>{const s=draws.map(f).sort((a,b)=>a-b);return [s[249],s[9749]]}
const methods=list.map(([key,name,v])=>({key,name,share:mean(v),ci:range(d=>mean(d.map(i=>v[i])))}))
const value=Object.fromEntries(list.map(([k,,v])=>[k,v]))
const gain=(a,b)=>({relative:mean(value[a])/mean(value[b])-1,ci:range(d=>mean(d.map(i=>value[a][i]))/mean(d.map(i=>value[b][i]))-1)})
const gains={meaning:gain('meaning','first'),shipped:gain('shipped','first'),shippedOverCleanlab:gain('shipped','cleanlab'),meaningOverShipped:gain('meaning','shipped')}
const gap={before:models.heldOut.loo.gap,after:models.heldOut[lean].gap}
const out={questions:ids.length,newSubjects:audit.rows.filter(r=>r.split==='ud').length,trials:200,methods,gains,gap,
  decisions:{meaning:gains.meaning.relative>=.1&&gains.meaning.ci[0]>0,lean:mean(value.shipped)>=mean(value.first)-.01&&gap.after.total<=gap.before.total/2}}
save('results/round2.json',out)
console.table(Object.fromEntries(methods.map(m=>[m.name,{share:m.share,low:m.ci[0],high:m.ci[1]}])))
console.log(gains,gap,out.decisions)
