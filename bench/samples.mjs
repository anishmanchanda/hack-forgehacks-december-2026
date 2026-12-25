import {questions,save} from './common.mjs'
// Chosen by reading the unseen questions: understandable without a picture and clear to demonstrate.
save('data/samples.json',['HB.59a','HB.34','WA.24b','WA.51'].map(id=>{
  const {text,answers}=questions.find(q=>q.id===id)
  return {id,text,answers:answers.slice(0,40).map(({text,correct},i)=>({id:'Student '+(i+1),text,mark:+correct}))}
}))
