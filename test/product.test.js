import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Worker} from 'node:worker_threads'
import {questions,read} from '../bench/common.mjs'
import {parse,csv,exportMarks} from '../src/table.js'
import {analyse,missing} from '../src/model.js'
import {loo,wordKernel} from '../src/loo.js'
import {level} from '../src/level.js'
import {tokens} from '../src/text.js'
import {practice,random} from '../src/practice.js'
const samples=read('data/samples.json'),a=samples[0].answers
test('tabs, commas, quotes, headers and names',()=>{
  assert.deepEqual(parse('Student\tAnswer\tMark\r\nSam\tWater, yes\tcorrect'),[{id:'Sam',text:'Water, yes',mark:1}])
  assert.deepEqual(parse('"A, ""B""\nC",cross\nTest,-2.5'),[
    {id:'Student 1',text:'A, "B"\nC',mark:0},{id:'Student 2',text:'Test',mark:-2.5}])
  assert.deepEqual(parse('Answer,Mark\na,YES\nb,NO\nc,tick\nd,incorrect').map(a=>a.mark),[1,0,1,0])
})
test('row errors and limits',()=>{
  assert.throws(()=>parse('a,1\nb,'),/Row 2 has no mark/)
  assert.throws(()=>parse('a,maybe'),/Row 1/)
  assert.throws(()=>parse('"a,1'),/quote/)
  assert.throws(()=>parse('a,1\n'.repeat(301)),/300/)
  assert.throws(()=>parse('a'.repeat(1001)+',0'),/1,000/)
})
test('formula guard and CSV round trip',()=>{
  for(const c of '=+-@\t\r')assert.equal(csv([[c+'test']]),'"\''+c+'test"')
  assert.equal(csv([[-2,'+3.5']]),'"-2","+3.5"')
  const values=[...a,{id:'Lee, J.',text:'"hi"\nx',mark:-5}]
  assert.deepEqual(parse(exportMarks(values)),values)
})
test('samples keep source marks',()=>{
  for(const s of samples){
    const q=questions.find(q=>q.id===s.id)
    assert.equal(s.answers.length,40)
    assert.ok(['uq','ud'].includes(q.split))
    assert.ok(!missing(s.answers))
    s.answers.forEach((v,i)=>{
      assert.equal(v.id,'Student '+(i+1))
      assert.ok(q.answers.some(x=>x.text===v.text&&+x.correct===v.mark))
    })
  }
})
test('held-out score, token offsets and twins',()=>{
  const data=a.map((v,i)=>({...v,mark:i%3*5-2}))
  data[1].text="Water water isn't cold, can’t it? 2.5"
  data[2].text=data[1].text
  data[4].text=data[1].text
  data[0].text='uniquequartz'
  const K=wordKernel(data.map(v=>v.text)),scores=loo(data)
  const out=analyse(data)
  assert.equal(out[0].twin,null)
  assert.equal(out[1].same.index,4)
  assert.equal(out[1].twin.index,2)
  out.forEach((r,i)=>{
    assert.equal(scores[i],r.suspicion)
    assert.equal(r.suspicion,Math.abs((data[i].mark+2)/10-r.expected))
    const z=r.contributions.reduce((s,c)=>{
      assert.equal(data[i].text.slice(c.start,c.end),c.word)
      return s+c.value
    },r.intercept)
    assert.ok(Math.abs(1/(1+Math.exp(-z))-r.expected)<1e-12)
    for(const key of ['same','twin']){
      const best=Math.max(...K[i].filter((_,j)=>i!==j&&(data[i].mark===data[j].mark)===(key==='same')))
      assert.equal(r[key]?.similarity,best<.2?undefined:best)
    }
  })
})
test('minimum data states',()=>{
  assert.match(missing(a.slice(0,10)),/12/)
  for(const high of [1,7])assert.match(missing(a.map((v,i)=>({mark:i<2?high:0}))),/3/)
  assert.throws(()=>analyse(a.map(()=>({mark:1}))),/All marks are the same/)
})
test('seeded practice only flips marks in a copy',()=>{
  const before=structuredClone(a),t=practice(a,8,random(123))
  assert.deepEqual(t,practice(a,8,random(123)))
  assert.equal(t.copy.filter((v,i)=>v.mark!==a[i].mark).length,4)
  assert.deepEqual(a,before)
})
test('worker runs 300 answers',async t=>{
  const answers=questions.flatMap(q=>q.answers).slice(0,300).map(v=>({text:v.text,mark:+v.correct}))
  const url=new URL('../src/worker.js',import.meta.url)
  const code=`import {parentPort} from 'node:worker_threads'
    globalThis.onmessage=null
    globalThis.postMessage=d=>parentPort.postMessage(d)
    await import('${url}')
    parentPort.on('message',data=>onmessage({data}))`
  const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(code)))
  t.after(()=>worker.terminate())
  const start=performance.now()
  const result=await new Promise((resolve,reject)=>{
    worker.once('message',resolve).once('error',reject)
    worker.postMessage({answers,mode:'analyse'})
  })
  t.diagnostic('300 answers in '+Math.round(performance.now()-start)+' ms')
  assert.equal(result.result.length,300)
})
test('static files and measured evidence',()=>{
  const source=p=>fs.readFileSync(p,'utf8'),html=source('index.html')
  assert.doesNotMatch(html,/<style| style=| on\w+=|<script(?![^>]*src=)/i)
  for(const [,p] of html.matchAll(/(?:src|href)="([^"#]+)"/g))assert.ok(fs.existsSync(p))
  for(const f of fs.readdirSync('src')){
    const js=source('src/'+f)
    assert.doesNotMatch(js,/experiment|innerHTML|localStorage|sessionStorage/)
    for(const [,path] of js.matchAll(/(?:from |new URL\()'(.+?)'/g))assert.ok(fs.existsSync('src/'+path))
  }
  for(const p of ['results/round2.json','results/extra.json','data/samples.json']){
    assert.ok(source('src/app.js').includes(p))
    assert.ok(read(p))
  }
  assert.doesNotMatch(html+source('src/charts.js'),/68\.1|70\.5|54\.8/)
  assert.ok(fs.existsSync('rule.svg'))
  assert.match(read('vercel.json').headers[0].headers[0].value,/frame-ancestors 'none'/)
})

test('levelling reduces lean to the rarer mark and to length',()=>{
  const rows=[1,1,1,0,0,0].map((mark,i)=>({mark,text:'word '.repeat(i%3+1)}))
  const out=level([.8,.9,1,.1,.2,.3],rows)
  const gap=v=>(v[0]+v[1]+v[2]-v[3]-v[4]-v[5])/3
  assert.ok(Math.abs(gap(out)-.25*.7)<1e-9,'a quarter of the gap between marks is left')
  assert.ok(out[2]-out[0]<.2&&out[2]>out[0],'the length trend is halved')
  // Other scales were not tested, so their order is left alone.
  assert.deepEqual(level([3,1,2],[{mark:0,text:'a'},{mark:1,text:'b'},{mark:2,text:'c'}]),[3,1,2])
})
test('text without spaces, and vowel signs',()=>{
  assert.deepEqual(tokens('水蒸发了'),['水','蒸','发','了'])
  assert.deepEqual(tokens('हिन्दी water3'),['हिन्दी','water','3'])
  const data=Array.from({length:12},(_,i)=>({text:i%2?'水蒸发了':'冰融化了 h2o',mark:i%2}))
  data[1].mark=0
  const out=analyse(data)
  assert.equal(out.toSorted((x,y)=>y.priority-x.priority)[0].index,1)
  for(const r of out)for(const c of r.contributions)assert.equal(data[r.index].text.slice(c.start,c.end),c.word)
})
test('round two results follow from the saved rows',()=>{
  const round=read('results/round2.json'),models=read('results/round2-models.json'),audit=read('results/audit.json')
  const share=key=>round.methods.find(m=>m.key===key).share
  // The second script must reproduce the first round exactly.
  assert.ok(Math.abs(share('first')-audit.results.loo.overall.share)<1e-9)
  assert.ok(Math.abs(share('blend')-audit.results.ours.overall.share)<1e-9)
  const hits=models.rows.reduce((s,r)=>s+r.hits[models.chosen.lean],0)
  assert.ok(Math.abs(share('shipped')-hits/(800*61))<1e-9)
  assert.deepEqual(models.chosen.lean,'lean/0.75/0.5')
  assert.deepEqual(round.decisions,{meaning:false,lean:true})
})
