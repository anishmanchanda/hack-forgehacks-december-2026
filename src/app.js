import {parse,csv,exportMarks} from './table.js'
import {missing} from './model.js'
import {slipCount} from './practice.js'
import {plot,evidence} from './charts.js'
import {strength,LABELS} from './strength.js'
const $=id=>document.getElementById(id)
function add(parent,tag,text,cls=''){
  const node=document.createElement(tag)
  node.className=cls
  node.textContent=text
  parent.append(node)
  return node
}
function button(parent,label,click,cls){
  const b=add(parent,'button',label,cls)
  b.onclick=click
  return b
}
let answers=[],results=[],reviewed=new Set(),budget,current,binary,worker,trialWorker,question
let embedder,useMeaning=false,round3,waiting=0
const known=new Map()
const decisions=new Map()
const mark=m=>binary?(m?'Right':'Wrong'):String(m)
const makeWorker=()=>new Worker(new URL('./worker.js',import.meta.url),{type:'module'})
function load(set,sample=-1,confirmed=new Set()){
  resetTrial()
  worker?.terminate()
  answers=set.answers
  question=set.text
  results=[]
  decisions.clear()
  binary=answers.every(a=>a.mark===0||a.mark===1)
  $('plotHint').textContent=(binary?'Each dot is one answer.':'Each dot is one answer. Given marks run up the left side, with extra space for crowded scores.')+(binary?' Further from the middle means a stronger lean, scaled to this set.':'')+' Select a numbered ring to read it again.'
  $('count').textContent=answers.length
  $('question').textContent=question
  $('question').hidden=!question
  $('source').hidden=sample<0
  $('input').hidden=true
  $('own').setAttribute('aria-expanded','false')
  document.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-pressed',i===sample))
  $('work').hidden=true
  $('status').textContent=missing(answers)||'Checking marks…'
  if(missing(answers))return
  reviewed=confirmed
  budget=0
  if(useMeaning)addMeaning()
  else analyseSet()
}
const embeddings=()=>useMeaning?answers.map(a=>known.get(a.text)):undefined
// Decisions already made are kept when the way of comparing changes.
function analyseSet(){
  const confirmed=reviewed
  resetTrial()
  worker?.terminate()
  worker=makeWorker()
  worker.onerror=()=>{$('status').textContent='Analysis could not start. Reload the page and try again.'}
  worker.onmessage=({data})=>{
    $('status').textContent=data.error||''
    if(data.error)return
    // Answers already confirmed still teach the model but go to the back of the queue.
    results=data.result.sort((a,b)=>confirmed.has(a.index)-confirmed.has(b.index)||b.priority-a.priority)
    $('work').hidden=false
    $('budget').max=Math.floor(answers.length/2)
    $('budget').value=budget||Math.max(3,Math.round(answers.length/5))
    const k=slipCount(answers.length)
    $('hide').textContent='Hide '+k+(k===1?' slip':' slips')
    resizeList()
  }
  worker.postMessage({answers,mode:'analyse',embeddings:embeddings()})
}
function meaningState(message=''){
  $('meaningStatus').textContent=message
  $('meaningOn').textContent=useMeaning?'Comparing words and meaning':known.size?'Add meaning':'Add meaning (28 MB download)'
  $('meaningOn').setAttribute('aria-pressed',useMeaning)
  $('meaningOff').hidden=!useMeaning
}
function addMeaning(){
  const texts=[...new Set(answers.map(a=>a.text))].filter(t=>!known.has(t)),turn=++waiting
  if(!texts.length){
    useMeaning=true
    meaningState('Using words and meaning.')
    analyseSet()
    return
  }
  $('meaningOn').disabled=true
  $('meaningStatus').textContent='Loading the meaning model…'
  embedder??=new Worker(new URL('./embed.js',import.meta.url))
  const failed=()=>{
    embedder?.terminate()
    embedder=null
    $('meaningOn').disabled=false
    if(turn!==waiting)return
    const reload=!results.length
    useMeaning=false
    meaningState('The meaning model could not load, so only words are compared. Check the connection and try again.')
    if(reload)analyseSet()
  }
  embedder.onerror=failed
  embedder.onmessage=({data:d})=>{
    if(d.error)return failed()
    if(turn===waiting&&d.loaded)$('meaningStatus').textContent='Loading the meaning model… '+Math.round(100*d.loaded)+'%'
    if(turn===waiting&&d.read)$('meaningStatus').textContent='Reading for meaning… '+d.read+' of '+texts.length
    if(!d.embeddings)return
    d.texts.forEach((t,i)=>known.set(t,d.embeddings[i]))
    // An answer to an earlier request: the one for these answers is still on its way.
    if(!texts.every(t=>known.has(t)))return
    $('meaningOn').disabled=false
    if(turn===waiting)addMeaning()
  }
  embedder.postMessage(texts)
}
$('meaningOn').onclick=()=>{if(!useMeaning)addMeaning()}
$('meaningOff').onclick=()=>{
  waiting++
  useMeaning=false
  meaningState('Using words only.')
  analyseSet()
}
const kind=()=>useMeaning?'meaning':'words'
const levelOf=r=>strength(r.suspicion,kind())
function draw(){
  if(results.length)plot(results,answers,budget,mark,binary,show)
}
new ResizeObserver(()=>requestAnimationFrame(draw)).observe($('plot'))
function resizeList(){
  resetTrial()
  budget=Number($('budget').value)
  $('amount').value=budget
  draw()
  next(false)
}
$('budget').oninput=resizeList
function next(focus=true){
  show(results.slice(0,budget).findIndex(r=>!decisions.has(r.index)),focus)
}
$('undo').onclick=()=>{
  const i=[...decisions.keys()].at(-1)
  decisions.delete(i)
  const j=results.findIndex(r=>r.index===i)
  if(j>=budget){
    budget=j+1
    $('amount').value=$('budget').value=budget
    resetTrial()
    draw()
  }
  show(j,true)
}
function show(j,focus){
  current=j
  const top=results.slice(0,budget)
  $('progress').textContent=top.filter(r=>decisions.has(r.index)).length+' of '+budget+' read'
  const kinds=new Set(top.map(r=>answers[r.index].mark))
  $('oneSided').hidden=!binary||kinds.size>1
  $('oneSided').textContent='All '+budget+' are answers you marked '+mark([...kinds][0]).toLowerCase()+'. Slips the other way could be missed, so read a few of the others too.'
  $('undo').disabled=!decisions.size
  if(binary){
    const n=[0,0,0]
    for(const r of top)n[levelOf(r)]++
    $('hints').textContent='Strength of these '+budget+': '+n[2]+' strong, '+n[1]+' medium, '+n[0]+' weak.'+(n[2]?'':' No strong hints: this set gives the model little to go on, or your marks already agree.')
  }else $('hints').textContent=''
  $('list').replaceChildren()
  top.forEach(({index},i)=>{
    const a=answers[index],done=decisions.has(index)
    const b=button($('list'),'',()=>show(i,true))
    b.setAttribute('aria-current',i===current)
    add(b,'span',i+1,'number')
    add(b,'strong',a.id)
    add(b,'span',done?(decisions.get(index)===a.mark?'Kept':'Changed'):mark(a.mark),binary&&!a.mark&&!done?'wrong':'')
    if(binary)add(b,'em',LABELS[levelOf(results[i])]+' hint')
  })
  const panel=$('answer')
  panel.replaceChildren()
  if(j<0)summary(panel)
  else detail(panel,results[j])
  if(focus)panel.focus()
}
function detail(panel,r){
  const a=answers[r.index]
  add(panel,'h3',a.id)
  add(panel,'strong','You marked this: '+mark(a.mark),binary&&!a.mark?'wrong':'')
  const quote=add(panel,'blockquote','')
  // Underline only the three strongest words each way.
  const strongest=sign=>new Set([...new Map(r.contributions.filter(c=>c.value*sign>0).map(c=>[c.token,c.value*sign]))].sort((x,y)=>y[1]-x[1]).slice(0,3).map(x=>x[0]))
  const up=strongest(1),down=strongest(-1)
  let start=0
  for(const c of r.contributions){
    add(quote,'span',a.text.slice(start,c.start))
    add(quote,'span',c.word,up.has(c.token)?'up':down.has(c.token)?'down':'')
    start=c.end
  }
  add(quote,'span',a.text.slice(start))
  const legend=add(panel,'p','','hint')
  add(legend,'span',binary?'Leans right':'Leans higher','up')
  legend.append('  ·  ')
  add(legend,'span',binary?'Leans wrong':'Leans lower','down')
  if(binary){
    const n=levelOf(r),line=add(panel,'p',''),meter=add(line,'span','','meter')
    for(let i=0;i<3;i++)add(meter,'i','',i<=n?'on':'')
    add(line,'span',LABELS[n]+' hint. ','hint-level')
    const against=a.mark?1-r.expected:r.expected
    add(line,'span','From your other marks, the model puts '+Math.round(100*against)+'% on '+mark(1-a.mark).toLowerCase()+', the opposite of your mark. '+
      (n===2?'They lean clearly the other way.':against<=.5?'They don\'t disagree with you. It is listed because it fits less well than similar answers.':
        n===1?'They lean the other way, but not strongly.':'That is close to even, so it says little.'))
    if(round3){
      const b=round3[kind()].bands[n]
      add(panel,'p','In our simulated tests, '+Math.round(100*b.rate)+'% of '+LABELS[n].toLowerCase()+' hints were switched marks.','hint')
    }
    if(useMeaning)add(panel,'p','Meaning pushed this prediction towards '+mark(r.fromMeaning>0?1:0).toLowerCase()+'. The underlined words are only the word part.','hint')
  }else add(panel,'p','This answer is among those furthest from what your other marks predict.')
  if(r.twin){
    const b=answers[r.twin.index]
    add(panel,'h4','Closest answer you marked differently')
    add(panel,'strong',b.id+' · '+mark(b.mark))
    const shared=new Set(r.contributions.map(c=>c.token))
    const other=add(panel,'blockquote','','other')
    let offset=0
    for(const c of results.find(x=>x.index===r.twin.index).contributions){
      add(other,'span',b.text.slice(offset,c.start))
      add(other,shared.has(c.token)?'strong':'span',c.word)
      offset=c.end
    }
    add(other,'span',b.text.slice(offset))
  }else add(panel,'p','No similar answer has a different mark')
  if(decisions.has(r.index)){
    add(panel,'p','Reviewed · '+mark(decisions.get(r.index)))
    button(panel,'Continue',()=>next())
    return
  }
  function decide(m){
    decisions.set(r.index,m)
    next()
  }
  const actions=add(panel,'div','','actions')
  button(actions,'Keep my mark',()=>decide(a.mark),'primary')
  let field
  if(!binary){
    field=add(add(actions,'label','New mark '),'input','')
    field.type='number';field.step='any';field.required=true
    field.oninput=()=>field.setCustomValidity('')
  }
  button(actions,'Change my mark',()=>{
    if(binary)return decide(1-a.mark)
    field.setCustomValidity(field.valueAsNumber===a.mark?'Enter a different mark or keep this one.':'')
    if(field.reportValidity())decide(field.valueAsNumber)
  })
}
function summary(panel){
  const updated=answers.map((a,i)=>({...a,mark:decisions.get(i)??a.mark}))
  const changes=updated.flatMap((a,i)=>a.mark===answers[i].mark?[]:[[a.id,a.text,mark(answers[i].mark),mark(a.mark)]])
  add(panel,'h3','You kept '+(decisions.size-changes.length)+' and changed '+changes.length)
  if(decisions.size>budget)add(panel,'p','Includes answers reviewed before you reduced the list.')
  // Too few of one mark can't be analysed. Keep the edited marks here to download.
  const blocked=missing(updated)
  if(blocked)add(panel,'p',"Can't check again: "+blocked)
  const actions=add(panel,'div','','actions')
  if(!blocked)button(actions,'Check again with the new marks',()=>load({text:question,answers:updated},-1,new Set([...reviewed,...decisions.keys()])),'primary')
  button(actions,'Copy the changes',async e=>{
    const b=e.currentTarget
    const text=csv([['Student','Answer','Before','After'],...changes])
    try{await navigator.clipboard.writeText(text);b.textContent='Copied'}
    catch{
      const area=add(panel,'textarea',text)
      area.setAttribute('aria-label','Changes to copy')
      area.select()
    }
  })
  button(actions,'Download marks (CSV)',()=>{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([exportMarks(updated)],{type:'text/csv'}))
    link.download='marks.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  })
}
function resetTrial(){
  trialWorker?.terminate()
  $('trial').replaceChildren()
  $('trialStatus').textContent=''
  $('back').hidden=true
}
function runTrial(mode){
  resetTrial()
  $('back').hidden=false
  const status=$('trialStatus'),panel=$('trial')
  status.textContent='Checking a practice copy…'
  trialWorker=makeWorker()
  trialWorker.onmessage=({data:d})=>{
    if(d.error){status.textContent=d.error;return}
    if(d.progress){status.textContent='Practice · '+d.progress+' of 100';return}
    if(mode==='many'){
      const k=slipCount(answers.length)
      status.textContent='Average over 100 tries, reading '+budget+' of '+answers.length+' answers'
      for(const [name,n] of [['Mark Twice',d.caught],['Rarer mark first',d.rare],['Random',d.random]])add(panel,'p',name+' caught '+n.toFixed(1)+' of '+k)
      return
    }
    status.textContent='Practice · '+budget+' suggested'
    button(panel,'Reveal',e=>{
      e.currentTarget.remove()
      status.textContent='Caught '+d.caught+' of '+d.changed.length+' in the '+budget+' suggested'
      const report=document.createElement('div')
      panel.prepend(report)
      for(const i of d.changed)add(report,'p',(d.list.includes(i)?'Caught · ':'Missed · ')+answers[i].id+' · '+mark(answers[i].mark)+' → '+mark(d.copy[i].mark))
    },'primary')
    const ol=add(panel,'ol','')
    for(const i of d.list){
      const a=d.copy[i],li=add(ol,'li','')
      add(li,'strong',a.id+' · '+mark(a.mark))
      add(li,'blockquote',a.text,'other')
    }
  }
  trialWorker.postMessage({answers,budget,mode,embeddings:embeddings(),seed:crypto.getRandomValues(new Uint32Array(1))[0]})
}
$('hide').onclick=()=>runTrial('once')
$('repeat').onclick=()=>runTrial('many')
$('back').onclick=()=>{resetTrial();$('review').scrollIntoView()}
$('own').onclick=()=>{
  $('input').hidden=!$('input').hidden
  $('own').setAttribute('aria-expanded',!$('input').hidden)
  if(!$('input').hidden)$('paste').focus()
}
function preview(){
  $('load').disabled=true
  try{
    let heading=''
    const rows=parse($('paste').value,cells=>{heading='Skipped the first row as headings: '+cells.join(', ')+'. '}),error=missing(rows)
    $('preview').textContent=heading+rows.length+' answers. '+(error||'Ready to check.')
    $('load').disabled=!!error
    $('load').onclick=()=>load({answers:rows,text:$('prompt').value})
  }catch(e){$('preview').textContent=e.message}
}
$('paste').oninput=preview
$('file').onchange=async()=>{
  const file=$('file').files[0]
  if(!file)return
  $('paste').value=await file.text()
  preview()
}
async function json(path){
  const response=await fetch(path)
  if(!response.ok)throw Error(path)
  return response.json()
}
json('data/samples.json').then(samples=>{
  document.querySelectorAll('nav button:not(#own)').forEach((b,i)=>b.onclick=()=>load(samples[i],i))
  load(samples[0],0)
}).catch(()=>{$('status').textContent='Could not load samples. Start the local server with ./run.sh.'})
Promise.all([json('results/round2.json'),json('results/extra.json'),json('results/round3.json'),json('results/conflicts.json')]).then(data=>{
  round3=data[2]
  evidence(...data)
  if(results.length)show(current,false)
})
  .catch(()=>{$('study').textContent='Could not load the results files.'})
