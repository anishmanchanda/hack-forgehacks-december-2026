import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {read} from '../bench/common.mjs'

// Minimal DOM surface for testing event handlers without a browser dependency.
class Element {
  children=[]
  clientWidth=1080
  textContent=''
  append(...children){this.children.push(...children)}
  prepend(child){this.children.unshift(child)}
  replaceChildren(...children){this.children=children}
  setAttribute(k,v){this[k]=v}
  focus(){}
  scrollIntoView(){}
  find(text){
    if(this.textContent===text)return this
    for(const child of this.children){
      const match=child.find?.(text)
      if(match)return match
    }
  }
}
const html=fs.readFileSync('index.html','utf8')
const dom=Object.fromEntries(Array.from(html.matchAll(/ id="(.*?)"/g),m=>[m[1],new Element()]))
const nav=[...Array.from({length:4},()=>new Element()),dom.own]
globalThis.document={
  createElement:()=>new Element(),createElementNS:()=>new Element(),
  getElementById:key=>dom[key],querySelectorAll:q=>q.includes(':not')?nav.slice(0,4):nav
}
globalThis.ResizeObserver=class{observe(){}}
globalThis.fetch=async path=>({ok:true,json:()=>read(path)})
globalThis.onmessage=null
await import('../src/worker.js')
const asked=[]
let offline=false
globalThis.Worker=class{
  constructor(url){this.meaning=String(url).endsWith('embed.js')}
  terminate(){}
  postMessage(data){
    // The real meaning model is covered by embed.test.js. Here each text gets a small made-up vector.
    if(this.meaning){
      asked.push({data,reply:()=>this.onmessage({data:offline?{error:'offline'}:
        {texts:data,embeddings:data.map(t=>[/ran|runn/.test(t)?1:0,/see|saw/i.test(t)?1:0,t.length/200])}})})
      return
    }
    globalThis.postMessage=result=>this.onmessage({data:structuredClone(result)})
    globalThis.onmessage({data:structuredClone(data)})
  }
}
await import('../src/app.js')
await new Promise(resolve=>setImmediate(resolve))
test('sample, evidence and dot selection',()=>{
  assert.equal(dom.list.children.length,8)
  assert.equal(dom.bars.children.length,10)
  const {methods}=read('results/round2.json'),shown=dom.bars.children.map(r=>r.children[1].textContent)
  assert.deepEqual(shown.map(s=>s.split(' ')[0]),methods.map(m=>(100*m.share).toFixed(1)+'%'))
  assert.match(dom.loss.textContent,/Alone it found 51\.6%/)
  assert.match(dom.meaning.textContent,/73\.5%, 7\.8% more.*70\.8% and words with meaning 72\.8%/)
  assert.match(dom.real.textContent,/10 of the 10, against about 5\.2 .*only 1 of the 10/)
  const chart=dom.plot.children[0],dots=chart.children[1].children
  assert.equal(dots.length,40)
  assert.equal(dots.filter(g=>g.role==='button').length,8)
  dots[2].onfocus()
  assert.equal(dom.list.children[2]['aria-current'],true)
  assert.ok(chart.height<400)
  dots.forEach((d,i)=>{
    const [x,y]=d.transform.slice(10,-1).split(' ').map(Number)
    for(const other of dots.slice(0,i)){
      const [a,b]=other.transform.slice(10,-1).split(' ').map(Number)
      assert.ok(Math.hypot(x-a,y-b)>=(d.role?22:8)+(other.role?22:8))
    }
  })
})
test('review, undo, finish and check again',()=>{
  dom.answer.find('Change my mark').onclick()
  dom.undo.onclick()
  assert.equal(dom.progress.textContent,'0 of 8 read')
  for(let i=0;i<8;i++)dom.answer.find(i<2?'Change my mark':'Keep my mark').onclick()
  assert.ok(dom.answer.find('You kept 6 and changed 2'))
  assert.ok(dom.answer.find('Download marks (CSV)'))
  const names=()=>dom.list.children.map(b=>b.children[1].textContent),before=names()
  dom.answer.find('Check again with the new marks').onclick()
  assert.ok(names().every(n=>!before.includes(n)),'confirmed answers go to the back')
  assert.equal(dom.progress.textContent,'0 of 8 read')
})
test('changes that leave too few marks stay downloadable',()=>{
  dom.paste.value=Array.from({length:12},(_,i)=>'answer '+i+','+(i<3?'wrong':'right')).join('\n')
  dom.paste.oninput()
  dom.load.onclick()
  let changed=false
  while(!dom.answer.find('Download marks (CSV)')){
    const wrong=dom.answer.find('You marked this: Wrong')&&!changed
    if(wrong)changed=true
    dom.answer.find(wrong?'Change my mark':'Keep my mark').onclick()
  }
  assert.ok(changed)
  assert.ok(!dom.answer.find('Check again with the new marks'))
  assert.ok(dom.answer.find("Can't check again: Include at least 3 right and 3 wrong marks."))
  nav[0].onclick()
})
test('practice copies and numeric import',()=>{
  dom.hide.onclick()
  dom.trial.find('Reveal').onclick({currentTarget:{remove(){}}})
  assert.match(dom.trialStatus.textContent,/of 4 in the 8/)
  dom.repeat.onclick()
  assert.ok(dom.trial.find('Random caught 0.8 of 4'))
  dom.back.onclick()
  assert.equal(dom.progress.textContent,'0 of 8 read')
  dom.plot.clientWidth=328
  dom.paste.value=Array.from({length:12},(_,i)=>'answer '+i+','+(i%4)).join('\n')
  dom.paste.oninput()
  dom.load.onclick()
  assert.equal(dom.list.children.length,3)
  assert.ok(dom.answer.find('New mark '))
})
test('strength of each hint',()=>{
  nav[0].onclick()
  const labels=dom.list.children.map(b=>b.children[3].textContent),bands=read('results/round3.json').words.bands
  assert.ok(labels.every(l=>/^(Strong|Medium|Weak) hint$/.test(l)))
  const count=l=>labels.filter(x=>x.startsWith(l)).length
  assert.equal(dom.hints.textContent,`Strength of these 8: ${count('Strong')} strong, ${count('Medium')} medium, ${count('Weak')} weak.`)
  const weak=labels.indexOf('Weak hint')
  dom.list.children[weak].onclick()
  assert.ok(dom.answer.find('Weak hint. '))
  assert.ok(dom.answer.find('In our simulated tests, '+Math.round(100*bands[0].rate)+'% of weak hints were switched marks.'))
  assert.ok(!JSON.stringify(dom.answer).includes('lean the other way'),'weak hints get no confident wording')
})
test('meaning is optional, keeps decisions, and survives switching sets and failure',()=>{
  nav[0].onclick()
  assert.equal(asked.length,0,'nothing is downloaded until asked')
  dom.answer.find('Keep my mark').onclick()
  dom.meaningOn.onclick()
  // Switch sets while the first request is still running.
  nav[1].onclick()
  asked[0].reply()
  assert.match(dom.meaningStatus.textContent,/Loading|Reading/)
  asked.at(-1).reply()
  assert.equal(dom.meaningStatus.textContent,'Using words and meaning.')
  assert.equal(dom.progress.textContent,'0 of 8 read')
  dom.answer.find('Keep my mark').onclick()
  const seen=asked.length
  dom.meaningOff.onclick()
  assert.equal(dom.meaningStatus.textContent,'Using words only.')
  dom.meaningOn.onclick()
  assert.equal(asked.length,seen,'answers already read are not read again')
  const done=dom.list.children.filter(b=>b.children[2].textContent==='Kept').length
  assert.equal(dom.progress.textContent,done+' of 8 read')
  assert.equal(dom.undo.disabled,false,'decisions survive the change')
  offline=true
  nav[2].onclick()
  asked.at(-1).reply()
  assert.match(dom.meaningStatus.textContent,/could not load, so only words/)
  assert.equal(dom.list.children.length,8)
})
