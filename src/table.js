const numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
const marks=new Map(['wrong','right','incorrect','correct','no','yes','cross','tick','✗','✓','✘','✔','×','√'].map((m,i)=>[m,i%2]))
function rows(input,sep){
  const out=[]
  let row=[],field='',quoted=false,closed=false
  for(let i=0;i<=input.length;i++){
    const c=input[i]
    if(quoted){
      if(c===undefined)throw Error('Row '+(out.length+1)+' has an unclosed quote')
      if(c!=='"')field+=c
      else if(input[i+1]==='"'){field+=c;i++}
      else {quoted=false;closed=true}
    }else if(c===sep||c==='\n'||c==='\r'||c===undefined){
      row.push(field)
      field='';closed=false
      if(c!==sep){
        if(row.length>1||row[0].trim())out.push(row)
        row=[]
        if(c==='\r'&&input[i+1]==='\n')i++
      }
    }else if(closed){
      if(!/\s/.test(c))throw Error('Row '+(out.length+1)+' has text after a closing quote')
    }else if(c==='"'&&!field)quoted=true
    else field+=c
  }
  return out
}
// A first row is headings if its last cell isn't a mark but the next row's is, or if it names the columns.
const column=/^(?:student(?:'s|s'|’s)? )?(?:answers?|responses?|text)$/i
const toMark=cell=>{
  const raw=(cell??'').trim().toLowerCase()
  return numeric.test(raw)?Number(raw):marks.get(raw)
}
const isHeading=([first,second])=>{
  const last=first?.at(-1)?.trim()
  if(!last||first.length<2||numeric.test(last))return false
  return toMark(last)===undefined?/^(?:marks?|scores?|grades?|points?)$/i.test(last)||Number.isFinite(toMark(second?.at(-1))):
    column.test(first.at(-2).trim())
}
// `onHeading` receives the row that was skipped, so the page can say so.
export function parse(input,onHeading){
  input=input.replace(/^\uFEFF/,'')
  const first=input.replace(/"(?:[^"]|"")*"/g,'').split(/[\r\n]/).find(s=>s.trim())||''
  const data=rows(input,first.includes('\t')?'\t':',')
  const header=isHeading(data)
  const width=data[0]?.length
  if(header)onHeading?.(data[0])
  if(header)data.shift()
  if(data.length>300)throw Error('Use at most 300 answers.')
  return data.map((row,i)=>{
    const prefix='Row '+(i+1+Number(header))
    if(row.length<width||row.length<2||!row.at(-1).trim())throw Error(prefix+' has no mark')
    if(row.length!==width||width>3)throw Error(prefix+' needs answer, mark and an optional first student column')
    const text=row.at(-2),mark=toMark(row.at(-1))
    if(!text.trim())throw Error(prefix+' has no answer')
    if(text.length>1000)throw Error(prefix+' exceeds 1,000 characters')
    if(!Number.isFinite(mark))throw Error(prefix+' has an unrecognised mark')
    return {id:(width===3&&row[0])||'Student '+(i+1),text,mark}
  })
}
export function csv(rows){
  return rows.map(row=>row.map(value=>{
    let s=String(value)
    if(/^[=+@\t\r\n-]/.test(s)&&!numeric.test(s))s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
}
export const exportMarks=answers=>csv([['Student','Answer','Mark'],...answers.map(a=>[a.id,a.text,a.mark])])
