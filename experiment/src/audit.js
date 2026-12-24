// a,b are input indices. Optional classifier suspicion blends into the rank.
export function audit(answers,similarity,{variant='pair',power=4,shrink=.25,prior,mix=0}={}){
  const marks=answers.map(a=>a.mark),range=Math.max(...marks)-Math.min(...marks)
  const suspicion=marks.map(()=>0),pairs=[],mass=marks.map(()=>shrink),best=marks.map(()=>null)
  if(!range)return {pairs,suspicion}
  const vote=variant==='vote'
  for(let a=0;a<marks.length;a++)for(let b=a+1;b<marks.length;b++){
    const d=Math.abs(marks[a]-marks[b])/range,s=similarity(a,b)
    if(vote){
      const w=s**power
      mass[a]+=w;mass[b]+=w
      suspicion[a]+=w*d;suspicion[b]+=w*d
    }
    if(!d)continue
    const p={a,b,similarity:s,score:s*d}
    if(vote){
      if(!best[a]||s>best[a].similarity)best[a]=p
      if(!best[b]||s>best[b].similarity)best[b]=p
    }else{
      suspicion[a]=Math.max(suspicion[a],p.score)
      suspicion[b]=Math.max(suspicion[b],p.score)
      pairs.push(p)
    }
  }
  for(let i=0;i<marks.length;i++){
    if(vote)suspicion[i]/=mass[i]
    if(mix)suspicion[i]=(1-mix)*suspicion[i]+mix*prior[i]
    if(vote&&best[i]){
      const p=best[i]
      if(p.owner===undefined){pairs.push(p);p.score=suspicion[i];p.owner=i}
      else p.score=Math.max(p.score,suspicion[i])
    }
  }
  if(!vote&&mix)for(const p of pairs)p.score=(1-mix)*p.score+mix*Math.max(prior[p.a],prior[p.b])
  pairs.sort((x,y)=>y.score-x.score||y.similarity-x.similarity)
  return {pairs,suspicion}
}
export function budget(pairs,n,limit=8){
  const seen=new Set()
  for(const {a,b,score} of pairs){
    if(score<=0)break
    if(seen.size+Number(!seen.has(a))+Number(!seen.has(b))>limit)continue
    seen.add(a);seen.add(b)
    if(seen.size===limit)break
  }
  // Input order is shuffled in trials. Fill unused slots without mark information.
  for(let i=0;i<n&&seen.size<limit;i++)seen.add(i)
  return [...seen]
}
