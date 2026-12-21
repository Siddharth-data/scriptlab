import { createClient } from '@supabase/supabase-js'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env
export const db = url && key ? createClient(url, key) : null

export async function verifySession(token: string, id: string) {
  const api = import.meta.env.VITE_API_URL || 'http://localhost:8000'
  const response = await fetch(api + '/me', {
    headers: { Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok || (await response.json()).id !== id)
    throw new Error('Could not verify your account. Check API configuration or sign in again.')
}
