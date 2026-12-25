import {parse,csv,exportMarks} from './table.js'
import {missing} from './model.js'
import {slipCount} from './practice.js'
import {plot,evidence} from './charts.js'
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
  worker=makeWorker()
  worker.onerror=()=>{$('status').textContent='Analysis could not start. Reload the page and try again.'}
  worker.onmessage=({data})=>{
    $('status').textContent=data.error||''
    if(data.error)return
    // Answers already confirmed still teach the model but go to the back of the queue.
    results=data.result.sort((a,b)=>confirmed.has(a.index)-confirmed.has(b.index)||b.priority-a.priority)
    reviewed=confirmed
    $('work').hidden=false
    $('budget').max=Math.floor(answers.length/2)
    $('budget').value=Math.max(3,Math.round(answers.length/5))
    const k=slipCount(answers.length)
    $('hide').textContent='Hide '+k+(k===1?' slip':' slips')
    resizeList()
  }
  worker.postMessage({answers,mode:'analyse'})
}
function draw(){
  if(results.length)plot(results,answers,budget,mark,binary,show)
}
new ResizeObserver(draw).observe($('plot'))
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
  $('list').replaceChildren()
  top.forEach(({index},i)=>{
    const a=answers[index],done=decisions.has(index)
    const b=button($('list'),'',()=>show(i,true))
    b.setAttribute('aria-current',i===current)
    add(b,'span',i+1,'number')
    add(b,'strong',a.id)
    add(b,'span',done?(decisions.get(index)===a.mark?'Kept':'Changed'):mark(a.mark),binary&&!a.mark&&!done?'wrong':'')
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
  const opposite=binary&&(a.mark?r.expected<.5:r.expected>.5)
  add(panel,'p',opposite?'Your other marks lean the other way for answers like this.':
    binary?'This answer fits your other marks less well than most answers with the same mark and a similar length.':
    'This answer is among those furthest from what your other marks predict.')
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
  trialWorker.postMessage({answers,budget,mode,seed:crypto.getRandomValues(new Uint32Array(1))[0]})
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
    const rows=parse($('paste').value),error=missing(rows)
    $('preview').textContent=rows.length+' answers. '+(error||'Ready to check.')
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
Promise.all([json('results/round2.json'),json('results/extra.json')]).then(data=>evidence(...data))
  .catch(()=>{$('study').textContent='Could not load the results files.'})
