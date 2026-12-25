// Optional sentence-meaning model (Universal Sentence Encoder Lite) in a classic web worker.
// Its files come from this site's own meaning/ folder. The answers never leave the browser.
/* global tf, pieces, importScripts */
const base=new URL('../meaning/',location.href).href
let ready
async function start(){
  importScripts(...['tf-core','tf-converter','tf-backend-cpu','tf-backend-wasm'].map(f=>base+f+'.min.js'),new URL('pieces.js',location.href).href)
  tf.wasm.setWasmPaths(base)
  if(!await tf.setBackend('wasm').catch(()=>false))await tf.setBackend('cpu')
  await tf.ready()
  const response=await fetch(base+'vocab.json')
  if(!response.ok)throw Error('vocab.json')
  const split=pieces(await response.json())
  const model=await tf.loadGraphModel(base+'model.json',{onProgress:done=>postMessage({loaded:done})})
  return {split,model}
}
onmessage=async({data:texts})=>{
  try{
    const {split,model}=await (ready??=start()),out=[]
    for(let i=0;i<texts.length;i+=32){
      const ids=texts.slice(i,i+32).map(split)
      const indices=tf.tensor2d(ids.flatMap((v,row)=>v.map((_,at)=>[row,at])),undefined,'int32')
      const values=tf.tensor1d(ids.flat(),'int32')
      const result=await model.executeAsync({indices,values})
      out.push(...await result.array())
      tf.dispose([indices,values,result])
      postMessage({read:Math.min(texts.length,i+32)})
    }
    postMessage({texts,embeddings:out})
  }catch(e){
    ready=null
    postMessage({error:String(e?.message||e)})
  }
}
