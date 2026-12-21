import { Patterns, References, type Example } from './Patterns'
import { preview } from './client'
import { useState } from 'react'
import { db } from './client'

const labels = {
  hook: 'Hook', storytelling: 'Storytelling', clarity: 'Clarity',
  emotion: 'Emotional impact', drop_off: 'Possible drop-off',
  improvement: 'Try this', title: 'Title idea', visual: 'Visual idea',
  refinement: 'Suggested delivery · pause at the blank line',
}
type Review = Record<keyof typeof labels, string> & { references: Example[] }
type Input = { body: string; category: string; language: string }

export default function Feedback({ draft, apply }: { draft: Input; apply: (text: string) => void }) {
  const [result, setResult] = useState<{source: string; review: Review}>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { body, language, category } = draft
  const source = JSON.stringify({ body, language, category })
  const review = result?.source === source ? result.review : undefined
  const tooLong = body.length > 2000

  async function run() {
    setBusy(true)
    setError('')
    try {
      const { data: { session } } = await db!.auth.getSession()
      if (!session) return setError('Sign in again to analyze.')
      const response = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/analyze', {
        method: 'POST', body: source, signal: AbortSignal.timeout(285000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      })
      const data = await response.json()
      if (!response.ok) return setError(typeof data.detail === 'string' ? data.detail : 'Check the script and retry.')
      setResult({ source, review: data })
    } catch { setError('Could not reach the analysis service. Please retry.') }
    finally { setBusy(false) }
  }

  if (preview) return <Patterns draft={draft}/>
  return <section className="panel mt-6 grid gap-5" aria-busy={busy}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Creative feedback</h2>
      <button type="button" disabled={busy || !body.trim() || tooLong} onClick={run}>
        {busy ? 'Reading your script…' : review ? 'Analyze again' : 'Analyze script'}
      </button>
    </div>
    <p className="text-sm text-stone-600">Local Qwen3 4B · Qualitative suggestions only. Feedback is temporary. No audience data is used.</p>
    {tooLong && <p>Local analysis supports up to 2,000 characters. Longer drafts can still be saved.</p>}
    {error && <p role="alert">{error}</p>}
    {result && !review && <p>Script changed. Analyze again to refresh feedback.</p>}
    {review && <><b>Story references · {review.references.length}</b>
      <References rows={review.references}/></>}
    {review && <div className="grid gap-6 sm:grid-cols-2">
      {(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
        <article key={key} className={key === 'refinement' ? 'sm:col-span-2 bg-emerald-50 rounded-xl p-5' : ''}>
          <h3 className="font-semibold text-emerald-900">{labels[key]}</h3>
          <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{review[key]}</p>
          {key === 'refinement' && review.refinement !== body && <button type="button" className="link" onClick={() => apply(review.refinement)}>Use in editor</button>}
        </article>)}
    </div>}
  </section>
}
