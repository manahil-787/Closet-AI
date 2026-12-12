import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('Supabase configuration is missing. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
}

const STORAGE_KEY = 'closetai:owner-key'

export function getOwnerKey() {
  let key = localStorage.getItem(STORAGE_KEY)
  if (!key) {
    key = crypto.randomUUID()
    localStorage.setItem(STORAGE_KEY, key)
  }
  return key
}

// Every request carries the device's owner key so RLS ownership policies
// (request.headers -> 'x-owner-key') can enforce them server-side.
export const supabase = createClient(url, anonKey, {
  global: { headers: { 'x-owner-key': getOwnerKey() } },
})
