// Runs the fiddly steps of docs/teacher-trial.md on the helper's own computer. Nothing is uploaded.
//   node bench/trial.mjs make marks.csv    writes trial-sheet.csv (for the teacher) and trial-key.json (don't show the teacher)
//   node bench/trial.mjs score             compares the filled-in trial-sheet.csv with the key and prints the counts
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {parse,csv} from '../src/table.js'
import {analyse,missing} from '../src/model.js'
export function make(answers,rand=Math.random){
  const error=missing(answers)
  if(error)throw Error(error)
  if(new Set(answers.map(a=>a.mark)).size!==2)throw Error('The trial needs exactly two marks, such as right and wrong.')
  const shuffle=v=>{for(let i=v.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[v[i],v[j]]=[v[j],v[i]]}return v}
  const order=analyse(answers).sort((a,b)=>b.priority-a.priority).map(r=>r.index),k=Math.round(answers.length/5)
  const pick=[...order.slice(0,k).map(i=>[i,'suggested']),...shuffle(order.slice(k)).slice(0,k).map(i=>[i,'random'])]
  const key=shuffle(pick).map(([i,group],n)=>({id:'Answer '+(n+1),text:answers[i].text,mark:answers[i].mark,group}))
  return {sheet:csv([['Student','Answer','Mark'],...key.map(a=>[a.id,a.text,''])]),key:{answers:answers.length,key}}
}
export function score({answers,key},again){
  if(again.length!==key.length)throw Error('Expected '+key.length+' marked answers, found '+again.length+'.')
  const marks=new Map(again.map(a=>[a.id,a])),out={answers,suggested:{changed:0,read:0},random:{changed:0,read:0}}
  for(const {id,mark,group} of key){
    if(!marks.has(id))throw Error('Missing '+id+'.')
    out[group].read++
    out[group].changed+=marks.get(id).mark!==mark
  }
  return out
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,step,file]=process.argv
  try{
    if(step==='make'&&file){
      const {sheet,key}=make(parse(fs.readFileSync(file,'utf8')))
      for(const f of ['trial-sheet.csv','trial-key.json'])if(fs.existsSync(f))throw Error(f+' already exists. Move it first.')
      fs.writeFileSync('trial-sheet.csv',sheet)
      fs.writeFileSync('trial-key.json',JSON.stringify(key))
      console.log('Wrote trial-sheet.csv and trial-key.json. Give the teacher only the sheet.')
    }else if(step==='score'){
      const {answers,suggested:s,random:r}=score(JSON.parse(fs.readFileSync('trial-key.json')),parse(fs.readFileSync('trial-sheet.csv','utf8')))
      console.log(`| ${answers} | ${s.changed} / ${s.read} | ${r.changed} / ${r.read} |`)
    }else throw Error('Use: node bench/trial.mjs make marks.csv, then: node bench/trial.mjs score')
  }catch(e){console.error(e.message);process.exitCode=1}
}
