import {context,features,score} from '../src/pair.js'
import {cosine} from '../../src/text.js'
import {wordKernel} from '../../src/loo.js'
export const exact=t=>t.trim().toLowerCase().replace(/\s+/g,' ')
export function matrices(q,models){
  const texts=q.answers.map(a=>a.text),c=context(texts,q.text)
  const matrix=()=>texts.map(()=>new Float64Array(texts.length))
  const out={exact:matrix(),word:wordKernel(texts),char:matrix()}
  const entries=Object.entries(models)
  for(const [name] of entries)out[name]=matrix()
  texts.forEach((a,i)=>texts.slice(0,i).forEach((b,j)=>{
    const f=features(a,b,c)
    out.exact[i][j]=out.exact[j][i]=+(exact(a)===exact(b))
    out.char[i][j]=out.char[j][i]=f[10]
    for(const [name,m] of entries)out[name][i][j]=out[name][j][i]=score(f,m)
  }))
  return out
}
