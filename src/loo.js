import {tokens,vectors,cosine} from './text.js'
export function wordKernel(texts){
  const v=vectors(texts.map(tokens)).rows
  return v.map(x=>Float64Array.from(v,y=>cosine(x,y)))
}
// L2 logistic in the span of the training documents. At the optimum
// w = X' (y-p). Damped residual updates and a Newton step for the intercept.
export function loo(answers,K=wordKernel(answers.map(a=>a.text)),inspect,iterations=25){
  const n=answers.length,marks=answers.map(x=>x.mark),min=Math.min(...marks),range=Math.max(...marks)-min
  if(!range||n<2)return marks.map(()=>0)
  const y=marks.map(m=>(m-min)/range),sum=y.reduce((a,b)=>a+b)
  const alpha=new Float64Array(n),res=new Float64Array(n)
  const step=Math.min(.8,5/(4+Math.max(...K.map(row=>row.reduce((a,b)=>a+Math.abs(b),0)))))
  return y.map((target,h)=>{
    alpha.fill(0)
    let b=Math.log((sum-target+.1)/(n-1-sum+target+.1))
    for(let iter=0;iter<iterations;iter++){
      let g=-.01*b,d=.01
      for(let i=0;i<n;i++){
        if(i===h)continue
        let z=b
        const row=K[i]
        for(let j=0;j<n;j++)z+=row[j]*alpha[j]
        const p=1/(1+Math.exp(-z))
        res[i]=y[i]-p;g+=res[i];d+=p*(1-p)
      }
      // Remove the intercept component from the simultaneous weight update.
      for(let i=0;i<n;i++)if(i!==h)alpha[i]+=step*(res[i]-g/(n-1)-alpha[i])
      b+=.8*g/d
    }
    const intercept=b
    for(let j=0;j<n;j++)b+=K[h][j]*alpha[j]
    const expected=1/(1+Math.exp(-b))
    inspect?.(h,expected,intercept,alpha)
    return Math.abs(target-expected)
  })
}
