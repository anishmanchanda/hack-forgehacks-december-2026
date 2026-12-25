// Word pieces for the sentence-meaning model: the most likely split of a text into its 8,000 known pieces.
// Follows the published tokenizer of Universal Sentence Encoder Lite. A plain script, so a classic worker can load it.
globalThis.pieces=vocabulary=>{
  const index=new Map(vocabulary.map(([piece],i)=>[piece,i]).slice(6))
  const longest=Math.max(...vocabulary.map(([p])=>[...p].length))
  return text=>{
    const s=[...('\u2581'+text.normalize('NFKC').replace(/ /g,'\u2581'))],n=s.length
    const best=[0,...Array(n).fill(-Infinity)],from=Array(n+1).fill(null)
    for(let i=0;i<n;i++){
      let known=false,piece=''
      const offer=(end,id,score)=>{if(best[i]+score>=best[end]){best[end]=best[i]+score;from[end]=[i,id]}}
      for(let end=i+1;end<=Math.min(n,i+longest);end++){
        piece+=s[end-1]
        const id=index.get(piece)
        if(id!==undefined){known=true;offer(end,id,vocabulary[id][1])}
      }
      if(!known)offer(i+1,0,0)
    }
    const out=[]
    for(let end=n;end>0;end=from[end][0]){
      const id=from[end][1]
      if(id||out.at(-1)!==0)out.push(id)
    }
    return out.reverse()
  }
}
