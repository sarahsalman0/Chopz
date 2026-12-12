import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Null when the env vars are missing (e.g. a fresh clone without .env.local),
// so the app can show a setup message instead of crashing.
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null
