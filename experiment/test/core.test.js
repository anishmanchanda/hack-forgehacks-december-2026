import test from 'node:test'
import assert from 'node:assert/strict'
import {read,questions} from '../../bench/common.mjs'
import {trials} from '../bench/trials.mjs'
import {features,context,score} from '../src/pair.js'
import {audit,budget} from '../src/audit.js'
import {loo} from '../../src/loo.js'
test('symmetry and traps',()=>{
  const a='tibia contracts gastrocnemius relaxes',b='gastrocnemius contracts tibia relaxes'
  const texts=[a,b,'not hot','cold','two','3','2','water','watre']
  const c=context(texts)
  const f=(i,j)=>features(texts[i],texts[j],c)
  for(const x of texts)for(const y of texts)assert.deepEqual(features(x,y,c),features(y,x,c))
  assert.equal(f(0,1)[5],1)
  assert.equal(f(2,3)[4],1)
  assert.equal(f(2,3)[8],1)
  assert.equal(f(4,5)[7],1)
  assert.equal(f(4,6)[7],0)
  assert.ok(f(7,8)[0]>.7)
})
test('Python parity',()=>{
  const model=read('model/pair.json')
  for(const [x,p] of read('test/parity.json'))assert.ok(Math.abs(score(x,model)-p)<1e-6)
  if(existsSync('train/models.json'))for(const m of Object.values(read('train/models.json')))
    for(const [x,p] of m.parity)assert.ok(Math.abs(score(x,m)-p)<1e-6)
})
test('disjoint question ids',()=>{
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length)
  for(const q of questions)for(const a of q.answers)assert.equal(a.id.split('.').slice(0,2).join('.'),q.id)
})
test('seeded trials',()=>{
  const q=questions.find(q=>q.split==='fit'&&q.answers.length>=40)
  const run=[...trials(q)]
  assert.deepEqual(run,[...trials(q)])
  assert.equal(run.length,200)
  for(const t of run){
    assert.equal(new Set(t.changed).size,4)
    assert.equal(new Set(t.ids).size,40)
  }
})
test('numeric marks, twin and budget',()=>{
  const a=[-2,3,8,8].map((mark,i)=>({mark,text:i?'water':'rock'}))
  const sim=(i,j)=>i===1&&j===2?1:.1
  for(const variant of ['pair','vote']){
    const {pairs}=audit(a,sim,{variant})
    assert.deepEqual(budget(pairs,4,2),[1,2])
    if(variant==='pair')assert.equal(pairs[0].score,.5)
  }
  assert.deepEqual(audit(a.slice(2),sim).pairs,[])
  assert.deepEqual(loo(a),loo(a.map(x=>({...x,mark:(x.mark+2)/10}))))
})
test('200 answers',()=>{
  const t=questions.filter(q=>q.split==='fit').flatMap(q=>q.answers.map(a=>a.text)).slice(0,200)
  const m=read('model/pair.json'),start=performance.now(),c=context(t)
  for(let i=0;i<200;i++)for(let j=0;j<i;j++)score(features(t[i],t[j],c),m)
  assert.ok(performance.now()-start<1000)
})
import {rank} from '../src/rank.js'
test('shipped ranking and optional explanation',()=>{
  const a=[1,1,1,0].map(mark=>({text:'salt',mark}))
  const r=rank(a,'',read('model/pair.json'))
  assert.equal(r.ranked[0].a,3)
  assert.equal(r.twin(0).b,3)
})
test('saved audit budget and trial counts',()=>{
  const {rows}=read('../results/audit.json')
  assert.equal(rows.length,61)
  for(const r of rows)for(const s of Object.values(r.stats)){
    assert.equal(s.changes,800)
    assert.equal(s.reads,1600)
    assert.equal(s.upHits+s.downHits,s.hits)
  }
})
import {existsSync} from 'node:fs'
