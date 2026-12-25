const $=id=>document.getElementById(id)
const pct=x=>(100*x).toFixed(1)+'%'
function svg(parent,tag,attrs={},label=''){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
  el.textContent=label
  parent.append(el)
  return el
}
function caption(el,x,y,text,anchor='start'){
  svg(el,'text',{x,y,'text-anchor':anchor},text)
}
export function plot(results,answers,budget,mark,binary,open){
  const root=$('plot'),width=root.clientWidth
  if(!width)return
  root.replaceChildren()
  const marks=[...new Set(answers.map(a=>a.mark))].sort((a,b)=>b-a)
  const chart=svg(root,'svg',{width,role:'group','aria-label':'Predictions by given mark'})
  const bands=svg(chart,'g'),dots=svg(chart,'g')
  // Stretch the scale to this set, keeping 50/50 in the middle.
  const reach=Math.max(.1,...results.map(r=>Math.abs(r.expected-.5)))
  const label=r=>{
    const a=answers[r.index],prediction=binary?pct(r.expected)+' right':
      (marks.at(-1)+(marks[0]-marks.at(-1))*r.expected).toFixed(2)
    return a.id+' · Marked '+mark(a.mark)+' · Predicted '+prediction
  }
  $('alternative').replaceChildren(...results.map(r=>{
    const li=document.createElement('li')
    li.textContent=label(r)
    return li
  }))
  let y=0
  const points=[]
  if(!binary){
    // Use the observed scale on both axes. Expand crowded rows vertically
    // while keeping every dot at its exact horizontal prediction.
    const low=marks.at(-1),range=marks[0]-low
    const left=64,span=width-left-24
    let previous=0
    for(const m of marks){
      const baseline=Math.max(28+(marks[0]-m)/range*260,previous+24)
      const group=[]
      results.forEach((r,j)=>{
        if(answers[r.index].mark!==m)return
        const radius=j<budget?22:8,x=left+span*r.expected
        let cy=baseline
        for(const other of [...points,...group]){
          const gap=(radius+other.radius)**2-(x-other.x)**2
          if(gap>0)cy=Math.max(cy,other.y+Math.ceil(Math.sqrt(gap)))
        }
        group.push({x,y:cy,radius,j,color:'right'})
      })
      const axis=Math.min(...group.map(p=>p.y))
      caption(bands,0,axis+5,String(m))
      svg(bands,'line',{x1:left-22,x2:width,y1:axis,y2:axis,class:'rule'})
      previous=Math.max(...group.map(p=>p.y))
      points.push(...group)
    }
    y=previous+26
    caption(chart,left,y+18,String(low),'middle')
    caption(chart,width-24,y+18,String(marks[0]),'middle')
    caption(chart,width/2,y+42,'Expected mark','middle')
    chart.setAttribute('height',y+50)
  }else{
    for(const m of marks){
      const placed=[]
      const color=binary&&m===0?'wrong':'right'
      results.forEach((r,j)=>{
        if(answers[r.index].mark!==m)return
        const target=width/2+(r.expected-.5)/reach*(width/2-24),radius=j<budget?22:8
        // A small horizontal nudge keeps concentrated predictions readable.
        // Never move an answer across the halfway line.
        let best
        for(const dx of [0,-4,4,-8,8,-12,12,-16,16,-20,20,-24,24]){
          const x=target+dx
          if(x<radius||x>width-radius||(target-width/2)*(x-width/2)<0)continue
          let cy=radius
          for(const p of placed){
            const gap=(radius+p.radius)**2-(p.x-x)**2
            if(gap>0&&(cy-p.cy)**2<gap)cy=p.cy+Math.ceil(Math.sqrt(gap))
          }
          const cost=cy+Math.abs(dx)*.65
          if(!best||cost<best.cost)best={x,cy,radius,j,cost}
        }
        placed.push(best)
        placed.sort((a,b)=>a.cy-b.cy)
      })
      const height=Math.max(...placed.map(p=>p.cy+p.radius))
      caption(bands,2,y+17,'Marked '+mark(m))
      for(const p of placed)points.push({...p,y:y+24+height-p.cy,color})
      y+=height+32
      svg(bands,'line',{x1:0,x2:width,y1:y,y2:y,class:'rule'})
    }
    svg(bands,'line',{x1:width/2,x2:width/2,y1:0,y2:y,class:'mid'})
    const left='say wrong',right='say right'
    caption(chart,0,y+22,(width<520?'':'Your other marks ')+left)
    caption(chart,width,y+22,right,'end')
    if(width<520)caption(chart,width/2,y+44,'Your other marks','middle')
    chart.setAttribute('height',y+(width<520?52:32))
  }
  for(const {x,y,j,color} of points.sort((a,b)=>a.j-b.j)){
    const active=j<budget
    const g=svg(dots,'g',{transform:'translate('+x+' '+y+')',class:color})
    svg(g,'title',{},label(results[j]))
    svg(g,'circle',{r:active?13:6})
    if(!active)continue
    g.setAttribute('role','button')
    g.setAttribute('tabindex','0')
    g.setAttribute('aria-label',(j+1)+'. '+label(results[j]))
    svg(g,'circle',{r:16,class:'ring'})
    svg(g,'circle',{r:22,class:'target'})
    caption(g,0,5,j+1,'middle')
    g.onfocus=()=>open(j,false)
    g.onclick=()=>open(j,true)
    g.onkeydown=e=>{
      if(['Enter',' '].includes(e.key)){e.preventDefault();open(j,true)}
    }
  }
}

export function evidence(round,extra,option,conflicts){
  const {methods,gains}=round
  $('study').textContent=round.questions+' questions kept out of training and tuning, '+round.newSubjects+' of them in new subjects. We ran '+round.trials+' simulated marking sets per question, switching four marks at random. Two questions had fewer than 40 answers, so we used all of them. Random slips are easier to find than borderline calls.'
  for(const {key,name,share,ci} of methods){
    const row=document.createElement('div')
    const title=document.createElement('strong'),value=document.createElement('span')
    title.textContent=name
    value.textContent=pct(share)+' ('+ci.map(pct).join('–')+')'
    row.append(title,value)
    const bar=svg(row,'svg',{width:'100%',height:12,'aria-hidden':true})
    svg(bar,'rect',{width:pct(share),height:12,class:key==='shipped'?'right':'neutral'})
    $('bars').append(row)
  }
  const by=Object.fromEntries(methods.map(m=>[m.key,m]))
  $('direction').textContent='Mark Twice found '+pct(extra.direction.rightMarkedWrong)+' of right answers given a wrong mark and '+pct(extra.direction.wrongMarkedRight)+' of wrong answers given a right mark.'
  const total=conflicts.cases.length,held=conflicts.cases.filter(c=>c.split!=='fit'&&c.split!=='tune').length
  $('real').textContent='Real disagreements, with nothing switched: in this data, '+total+' groups of word-for-word identical answers had been marked both right and wrong. Reading a fifth of each question, Mark Twice suggested at least one copy in '+conflicts.suggested+' of the '+total+', against about '+conflicts.expectedAtRandom.toFixed(1)+' expected at random. This is an easy test: comparing text for exact matches would find them all, and only '+held+' of the '+total+' came from the questions kept out of tuning.'
  $('loss').textContent='We first trained a model to compare pairs of answers. Alone it found '+pct(by.pair.share)+' of the changes, and blended half and half with learning from the other marks it found '+pct(by.blend.share)+'. Learning from the other marks without it found '+pct(by.first.share)+', so we dropped it.'
  $('meaning').textContent='We also added a pre-trained model of sentence meaning. It found '+pct(by.meaning.share)+', '+pct(gains.meaning.relative)+' more than our first version. Our rule asked for 10% more before giving everyone a 28 MB download, so it is off unless you add it. Scored exactly as this page works, words alone found '+pct(option.words.share)+' and words with meaning '+pct(option.meaning.share)+' ('+option.meaning.ci.map(pct).join('–')+').'
  $('strengths').textContent='How often a suggestion was a switched mark, by strength: '+option.words.bands.toReversed().map(b=>b.label.toLowerCase()+' '+pct(b.rate)).join(', ')+'. With meaning added: '+option.meaning.bands.toReversed().map(b=>b.label.toLowerCase()+' '+pct(b.rate)).join(', ')+'. With fewer slips in a set, fewer strong hints will be slips.'
  const f=extra.flagged
  $('bias').textContent='Unusual good answers can be flagged. On unaltered marks, among the fifth suggested for review, '+pct(f.short.share)+' came from the shortest third, '+pct(f.middle.share)+' from the middle and '+pct(f.long.share)+' from the longest. '+pct(f.right.share)+' were marked right and '+pct(f.wrong.share)+' wrong.'
  const curve=svg($('curve'),'svg',{viewBox:'0 0 400 212',role:'img','aria-label':'Share found by number read. Values follow in the text version.'})
  const x=n=>46+16*n,y=p=>164-150*p
  for(const p of [0,.5,1]){
    caption(curve,40,y(p)+5,p*100+'%','end')
    svg(curve,'line',{x1:46,x2:370,y1:y(p),y2:y(p),class:'rule'})
  }
  for(const {read} of extra.budget)caption(curve,x(read),184,read,'middle')
  caption(curve,205,206,'Answers read','middle')
  const details=document.createElement('details'),summary=document.createElement('summary')
  summary.textContent='See percentages by number read'
  details.append(summary)
  const legend=document.createElement('p')
  legend.textContent='Solid — Mark Twice · Dashed — rarer mark · Dotted — random'
  for(const [key,dash] of [['shipped','none'],['rare','8 5'],['random','2 4']]){
    svg(curve,'polyline',{points:extra.budget.map(r=>x(r.read)+','+y(r[key].share)).join(' '),fill:'none',stroke:key==='shipped'?'#1d4e89':'#526277','stroke-width':3,'stroke-dasharray':dash})
  }
  for(const r of extra.budget){
    const p=document.createElement('p')
    p.textContent=r.read+' read · Mark Twice '+pct(r.shipped.share)+' · Rarer mark '+pct(r.rare.share)+' · Random '+pct(r.random.share)
    details.append(p)
  }
  $('curve').append(legend,details)
}
