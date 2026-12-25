// Runs the page's real sentence-meaning worker.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {read} from '../bench/common.mjs'
const root=new URL('../',import.meta.url),saved=read('test/embed.json'),texts=Object.keys(saved)
// WebAssembly can't start here, so this also proves the fallback to plain JavaScript. docs/tools/browser.py covers WebAssembly.
// A bare context without Node's own globals, so TensorFlow.js behaves as it does in a browser worker.
const got=[],context=vm.createContext({
  console,performance,TextDecoder,TextEncoder,setTimeout,clearTimeout,URL,Request,Response,Headers,WebAssembly,ArrayBuffer,Uint8Array,
  fetch:async url=>new Response(fs.readFileSync(new URL(url.url??url)),{headers:{'content-type':String(url.url??url).endsWith('.wasm')?'application/wasm':'application/json'}}),
  location:{href:new URL('src/embed.js',root).href},
  postMessage:d=>got.push(structuredClone(d))
})
context.WorkerGlobalScope=Object
const run=url=>vm.runInContext(fs.readFileSync(new URL(url),'utf8'),context,{filename:String(url)})
context.self=context
context.importScripts=(...urls)=>urls.forEach(run)
test('the meaning worker reproduces the embeddings used in the tests',async t=>{
  run(new URL('src/embed.js',root))
  await context.onmessage({data:texts})
  const done=got.at(-1)
  assert.equal(done.error,undefined)
  assert.deepEqual(done.texts,texts)
  assert.equal(done.embeddings.length,texts.length)
  done.embeddings.forEach((e,i)=>{
    assert.equal(e.length,512)
    assert.ok(Math.max(...e.map((v,k)=>Math.abs(v-saved[texts[i]][k])))<1e-3,'matches the saved embedding')
  })
  t.diagnostic('backend: '+context.tf.getBackend())
  assert.ok(got.some(d=>d.loaded===1),'reports download progress')
})
