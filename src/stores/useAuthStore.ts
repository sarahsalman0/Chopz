import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '../lib/supabase'

type AuthStatus = 'loading' | 'signed-out' | 'signed-in'

type SignUpResult = { error: string | null; needsConfirmation: boolean }

type AuthState = {
  status: AuthStatus
  session: Session | null
  init: () => () => void
  signUp: (email: string, password: string) => Promise<SignUpResult>
  logIn: (email: string, password: string) => Promise<string | null>
  logOut: () => Promise<void>
}

const NOT_CONFIGURED = 'Sign-in is not set up yet: the Supabase keys are missing.'

function setSession(session: Session | null) {
  useAuthStore.setState({ session, status: session ? 'signed-in' : 'signed-out' })
}

export const useAuthStore = create<AuthState>(() => ({
  status: 'loading',
  session: null,

  // Loads any saved session and keeps the store in sync with Supabase.
  // Returns an unsubscribe function for the effect cleanup.
  init: () => {
    if (!supabase) {
      setSession(null)
      return () => {}
    }
    void supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => data.subscription.unsubscribe()
  },

  signUp: async (email, password) => {
    if (!supabase) return { error: NOT_CONFIGURED, needsConfirmation: false }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) return { error: error.message, needsConfirmation: false }
    // With email confirmation on, Supabase returns a user but no session.
    return { error: null, needsConfirmation: !data.session }
  },

  logIn: async (email, password) => {
    if (!supabase) return NOT_CONFIGURED
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? error.message : null
  },

  logOut: async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setSession(null)
  },
}))
