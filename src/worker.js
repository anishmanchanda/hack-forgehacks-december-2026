import {analyse} from './model.js'
import {wordKernel} from './loo.js'
import {practice,random,slipCount} from './practice.js'

onmessage=({data:{answers,budget,mode,seed}})=>{
  try{
    const rand=random(seed)
    if(mode==='analyse')postMessage({result:analyse(answers)})
    else if(mode==='once')postMessage(practice(answers,budget,rand))
    else{
      const kernel=wordKernel(answers.map(a=>a.text))
      let caught=0,rare=0
      for(let i=1;i<=100;i++){
        const trial=practice(answers,budget,rand,kernel)
        caught+=trial.caught
        rare+=trial.rare
        postMessage({progress:i})
      }
      postMessage({caught:caught/100,rare:rare/100,random:budget/answers.length*slipCount(answers.length)})
    }
  }catch(e){postMessage({error:e.message})}
}
