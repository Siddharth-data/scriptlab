import Feedback from "./Feedback"
import { useEffect, useState, type FormEvent } from 'react'
import { db } from './client'

const languages = { tamil: 'Tamil', tanglish: 'Tanglish', english: 'English' }
type Draft = { id?: string; title: string; body: string; language: keyof typeof languages; category: string }
const blank: Draft = { title: '', body: '', language: 'tanglish', category: 'Storytelling' }
const columns = 'id,title,body,language,category'

export default function Workspace() {
  const [scripts, setScripts] = useState<Draft[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [status, setStatus] = useState('Loading scripts…')
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    db!.from('scripts').select(columns).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        setStatus(error ? 'Could not load scripts. Check the database setup.' : '')
        setScripts(data ?? [])
      })
    return () => { active = false }
  }, [reload])

  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function open(next: Draft | null) {
    if (dirty && !confirm('Discard unsaved changes?')) return
    setDirty(false)
    setDraft(next)
    setStatus('')
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!draft || busy) return
    const { id, ...fields } = draft
    fields.title = fields.title.trim()
    if (!fields.title || !fields.body.trim()) return setStatus('Enter a title and script.')
    setBusy(true)
    setStatus('')
    try {
      const table = db!.from('scripts')
      const query = id ? table.update(fields).eq('id', id) : table.insert(fields)
      const { data, error } = await query.select(columns).single()
      if (error) throw error
      setScripts([data, ...scripts.filter(s => s.id !== data.id)])
      setDraft(data)
      setDirty(false)
      setStatus('Saved')
    } catch { setStatus('Save failed. Your edits are still here. Check your connection and retry.') }
    finally { setBusy(false) }
  }

  if (!draft) return <>
    <div className="mb-7 flex items-center justify-between"><h2>My scripts</h2>
      <button disabled={!!status} onClick={() => open(blank)}>+ New script</button></div>
    {status ? <p role="status">{status} {status.startsWith('Could') &&
      <button onClick={() => { setStatus('Loading scripts…'); setReload(reload + 1) }}>Retry</button>}</p>
      : !scripts.length ? <p className="panel">Start your first script. Saved drafts will appear here.</p>
      : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{scripts.map(s =>
        <button key={s.id} className="panel text-left wrap-anywhere hover:border-emerald-800" onClick={() => open(s)}>
          <small>{languages[s.language]} · {s.category}</small>
          <strong className="my-3 block truncate text-xl">{s.title}</strong>
          <span className="line-clamp-3 font-normal">{s.body}</span>
        </button>)}</div>}
  </>
  function change(patch: Partial<Draft>) {
    setDraft({ ...draft!, ...patch })
    setDirty(true)
    setStatus('')
  }
  return <form data-dirty={dirty} onSubmit={save} className="mx-auto max-w-4xl">
    <div className="mb-5 flex items-center justify-between">
      <button type="button" className="link" disabled={busy} onClick={() => open(null)}>← My scripts</button>
      <button disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save script'}</button>
    </div>
    <p role="status">{status}</p>
    <fieldset disabled={busy} className="panel grid gap-5">
      <label>Title<input required maxLength={160} value={draft.title} onChange={e => change({ title: e.target.value })}/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Language<select value={draft.language} onChange={e => change({ language: e.target.value as Draft['language'] })}>
          {Object.entries(languages).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Category<select value={draft.category} onChange={e => change({ category: e.target.value })}>
          {['Storytelling','Comedy','Education','Lifestyle','Review','Other'].map(c => <option key={c}>{c}</option>)}
        </select></label>
      </div>
      <label>Script<textarea required rows={12} maxLength={12000} placeholder="Write or paste your script…"
        value={draft.body} onChange={e => change({ body: e.target.value })}/></label>
      <small>{draft.body.length} / 12,000</small>
    </fieldset>
    <Feedback draft={draft} apply={body => change({ body })} />
  </form>
}
