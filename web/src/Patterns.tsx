import { useEffect, useState } from 'react'

export type Example = {language:string; category:string; hook_type:string; storytelling_pattern:string; body:string}
type Script = Pick<Example, 'language'|'category'|'body'>

export function References({rows}: {rows:Example[]}) {
  return <div className="grid gap-3">
    {rows.map(row => <details key={row.body} className="rounded-xl bg-[#f6f5ee] p-4">
      <summary className="cursor-pointer"><b>{row.hook_type}</b> · {row.storytelling_pattern}</summary>
      <p className="mt-3 leading-7">{row.body}</p>
    </details>)}
  </div>
}

export function Patterns({draft}: {draft:Script}) {
  const [rows,setRows] = useState<Example[]>([])
  const [error,setError] = useState(false)
  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'examples.tsv').then(r => {
      if (!r.ok) throw Error()
      return r.text()
    }).then(text => {
      const [header,...lines] = text.trim().split(/\r?\n/)
      const names = header.split('\t')
      setRows(lines.map(line => Object.fromEntries(line.split('\t').map((v,i) => [names[i],v])) as Example))
    }).catch(() => setError(true))
  }, [])
  const terms = new Set(draft.body.toLowerCase().split(/[\s.,!?]+/).filter(w => w.length > 2))
  const score = (r:Example) => r.body.toLowerCase().split(/[\s.,!?]+/).filter(w => terms.has(w)).length
  const matches = rows.filter(r => r.language === draft.language && r.category === draft.category)
    .sort((a,b) => score(b)-score(a)).slice(0,3)
  const lines = draft.body.trim().split(/(?<=[.!?…])\s+|\n+/)
  return <section className="panel mt-6 grid gap-4">
    <h2>Story workshop</h2>
    <p>Browser preview · Writing prompts and original examples matched by language, category and shared words. AI critique runs in the local app.</p>
    {draft.body.trim() && <div className="border-l-2 border-emerald-700 pl-4 wrap-anywhere">
      <b>Read your opening aloud</b>
      <p className="my-2 font-serif text-xl">“{lines[0].slice(0,160)}{lines[0].length>160?'…':''}”</p>
      <p>{lines[0].split(/\s+/).length>15 ? 'Try starting at the first action. What can you move into the next shot?' :
        lines.length===1 ? 'What would make a viewer want the next line?' :
        'Cover the last line. What question does the first line leave open? Does the ending answer it?'}</p>
    </div>}
    <References rows={matches}/>
    {!matches.length && <p>{error?'Could not load the examples.':rows.length?'No exact match yet. Try Storytelling.':'Loading examples…'}</p>}
  </section>
}

export function Demo() {
  const [draft,set] = useState({language:'tanglish',category:'Comedy',body:'Gym join panni oru maasam aachu. Trainer daily call panraaru. Naan dhaan innum pogala.'})
  return <div className="mx-auto max-w-3xl pb-12">
    <h2>Try a draft</h2>
    <p className="mb-5">This scratchpad stays in your tab. Sign in to save scripts.</p>
    <div className="grid grid-cols-2 gap-4">
      <label>Language<select value={draft.language} onChange={e=>set({...draft,language:e.target.value})}>
        {['Tanglish','Tamil','English'].map(s=><option key={s} value={s.toLowerCase()}>{s}</option>)}
      </select></label>
      <label>Category<select value={draft.category} onChange={e=>set({...draft,category:e.target.value})}>
        {['Storytelling','Comedy','Education','Lifestyle','Review','Other'].map(s=><option key={s}>{s}</option>)}
      </select></label>
    </div>
    <label className="mt-4 block">Script<textarea maxLength={12000} rows={5} value={draft.body} onChange={e=>set({...draft,body:e.target.value})}/></label>
    <Patterns draft={draft}/>
  </div>
}
