import {loo} from '../../src/loo.js'
import {context,features,score} from './pair.js'

// The winning ranking charges one read per answer. Opening a twin is
// optional and would require a separate read if it is outside that list.
export function rank(answers,question,model){
  const suspicion=loo(answers)
  const texts=answers.map(x=>x.text),c=context(texts,question)
  const ranked=suspicion.map((score,a)=>({a,score})).sort((x,y)=>y.score-x.score)
  function twin(a){
    let best=null
    for(let b=0;b<answers.length;b++){
      if(answers[a].mark===answers[b].mark)continue
      const similarity=score(features(texts[a],texts[b],c),model)
      if(!best||similarity>best.similarity)best={a,b,similarity}
    }
    return best
  }
  return {ranked,suspicion,twin}
}
