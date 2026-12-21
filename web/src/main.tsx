import { Demo } from './Patterns'
import { preview } from './client'
import { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { db, verifySession } from './client'
import Workspace from './Workspace'
import './style.css'

function Welcome() {
  const [demo, setDemo] = useState(false)
  const [register, setRegister] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!db || busy) return
    const form = new FormData(event.currentTarget)
    const credentials = { email: String(form.get('email')).trim(), password: String(form.get('password')) }
    setBusy(true)
    setMessage('')
    try {
      const { data, error } = register
        ? await db.auth.signUp({ ...credentials, options: { emailRedirectTo: location.origin + import.meta.env.BASE_URL } })
        : await db.auth.signInWithPassword(credentials)
      if (error) setMessage(error.message)
      else if (!data.session) setMessage('Check your inbox for a confirmation link, then sign in.')
    } catch {
      setMessage('Could not reach Supabase. Please try again.')
    } finally { setBusy(false) }
  }

  if (demo) return <><button className="link" onClick={()=>setDemo(false)}>← Back to sign in</button><Demo/></>
  return <div className="grid items-center gap-12 py-[6vh] lg:grid-cols-[1.5fr_1fr]">
    <section>
      <h1 className="text-[clamp(3rem,7vw,7rem)] leading-none">Better scripts.<br/><em>Same voice.</em></h1>
      <p className="mt-7 max-w-md text-xl">Creative feedback for Reels and Shorts in Tamil, Tanglish and English.</p>
      {preview && <><button className="mt-6" onClick={()=>setDemo(true)}>Try the story workshop →</button>
        <p className="mt-3 text-sm">Free browser preview · No account needed · AI available locally</p></>}
    </section>
    <form onSubmit={submit} className="panel grid gap-5">
      <h2>{register ? 'Create an account' : 'Welcome back'}</h2>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" required minLength={register ? 8 : 1}
        autoComplete={register ? 'new-password' : 'current-password'} /></label>
      <button disabled={!db || busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      <button type="button" className="link" disabled={busy} onClick={() => { setRegister(!register); setMessage('') }}>
        {register ? 'Already registered? Sign in' : 'New to ScriptLab? Create an account'}
      </button>
      <p role="status">{db ? message : 'Connect Supabase in web/.env.local to enable sign-in.'}</p>
    </form>
  </div>
}

function Account({ session }: { session: Session }) {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    verifySession(session.access_token, session.user.id)
      .then(() => { if (active) { setReady(true); setError('') } })
      .catch(() => { if (active) setError('Session verification failed. Check the API connection or sign in again.') })
    return () => { active = false }
  }, [session.access_token, session.user.id, retry])
  return <>
    {error && <p role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></p>}
    {ready ? <Workspace /> : !error && 'Checking session…'}
  </>
}

function App() {
  const [session, setSession] = useState<Session | null | undefined>(db ? undefined : null)
  const [error, setError] = useState('')
  useEffect(() => {
    const subscription = db?.auth.onAuthStateChange((_, next) => setSession(next)).data.subscription
    return () => subscription?.unsubscribe()
  }, [])
  return <main className="mx-auto max-w-7xl px-6 pb-12 md:px-12">
    <header className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 py-6">
      <strong className="text-2xl tracking-tight">ScriptLab</strong>
      {session && <div className="flex flex-wrap items-center gap-4 text-sm">{session.user.email}
        <button className="link" onClick={async () => {
          if (document.querySelector('form[data-dirty="true"]') && !confirm('Sign out and discard unsaved changes?')) return
          const result = await db!.auth.signOut({ scope: 'local' })
          setError(result.error?.message ?? '')
        }}>Sign out</button></div>}
    </header>
    {error && <p role="alert">{error}</p>}
    {session === undefined ? 'Loading…' : session ? <Account key={session.user.id} session={session}/> : <Welcome/>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
