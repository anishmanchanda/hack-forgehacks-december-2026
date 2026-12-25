const numbers='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
// Chinese, Japanese, Thai, Lao, Khmer and Burmese don't put spaces between words, so each character is a token.
// Vowel signs stay attached to their letters, as in Hindi.
const solid='\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}\\p{sc=Thai}\\p{sc=Lao}\\p{sc=Khmer}\\p{sc=Myanmar}'
export const words=new RegExp('-?\\d+(?:\\.\\d+)?|(?=\\p{L})['+solid+']\\p{M}*|(?:(?!['+solid+'])\\p{L}\\p{M}*)+','gu')
export function stem(w){
  if(w.length<4)return w
  return w.replace(/ies$/,'y').replace(/(?<!s)s$/,'').replace(/(.{3})(ing|ed)$/,'$1').replace(/(.{3})e$/,'$1')
}
export function tokens(text){
  return (text.toLowerCase().replace(/n['’]t\b/g,' not').match(words)||[])
    .map(w=>numbers.includes(w)?String(numbers.indexOf(w)):stem(w))
}
const stop=new Set(tokens('a an the of to in and is was were it for be are that this they on by with as at because would will can do does'))
export const content=t=>tokens(t).filter(w=>!stop.has(w))
export function grams(t){
  const s=' '+t.toLowerCase().replace(/\s+/g,' ')+' ', g=[]
  for(let n=3;n<=5;n++)for(let i=n;i<=s.length;i++)g.push(s.slice(i-n,i))
  return g
}
export function vectors(docs){
  const df=new Map()
  for(const d of docs)for(const w of new Set(d))df.set(w,(df.get(w)||0)+1)
  const idf=w=>1+Math.log((docs.length+1)/(1+(df.get(w)||0)))
  const rows=docs.map(d=>{
    const v=new Map()
    for(const w of d)v.set(w,(v.get(w)||0)+idf(w))
    const norm=Math.sqrt([...v.values()].reduce((s,x)=>s+x*x,0))
    for(const [w,x] of v)v.set(w,x/norm)
    return v
  })
  return {df,idf,rows}
}
export function cosine(a,b){
  if(a.size>b.size)return cosine(b,a)
  let s=0
  for(const [w,x] of a)s+=x*(b.get(w)||0)
  return Math.min(1,s)
}
