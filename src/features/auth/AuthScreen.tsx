import { useState, type FormEvent } from 'react'
import { useAuthStore } from '../../stores/useAuthStore'

type Mode = 'log-in' | 'sign-up'

const MIN_PASSWORD = 8

export function AuthScreen() {
  const signUp = useAuthStore((s) => s.signUp)
  const logIn = useAuthStore((s) => s.logIn)

  const [mode, setMode] = useState<Mode>('log-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const isSignUp = mode === 'sign-up'

  function switchMode() {
    setMode(isSignUp ? 'log-in' : 'sign-up')
    setError(null)
    setNotice(null)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (isSignUp && password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    setBusy(true)
    if (isSignUp) {
      const result = await signUp(email.trim(), password)
      if (result.error) setError(result.error)
      else if (result.needsConfirmation)
        setNotice(`Check ${email.trim()} for a link to confirm your account, then log in.`)
    } else {
      const message = await logIn(email.trim(), password)
      if (message) setError(message)
    }
    setBusy(false)
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-bg p-6 text-text">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <h1 className="text-center text-4xl font-bold tracking-tight">Chopz</h1>
        <p className="mt-2 text-center text-lg text-text-muted">Your AI hair-cutting coach.</p>

        <h2 className="mt-8 text-2xl font-semibold">{isSignUp ? 'Create an account' : 'Log in'}</h2>

        <form className="mt-4 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          <label className="flex flex-col gap-2 text-lg font-medium">
            Email
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-border-strong bg-bg px-4 py-3 text-lg font-normal focus:outline-2 focus:outline-offset-2 focus:outline-accent"
            />
          </label>
          <label className="flex flex-col gap-2 text-lg font-medium">
            Password
            <input
              type="password"
              required
              minLength={isSignUp ? MIN_PASSWORD : undefined}
              aria-describedby={isSignUp ? 'password-hint' : undefined}
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border-strong bg-bg px-4 py-3 text-lg font-normal focus:outline-2 focus:outline-offset-2 focus:outline-accent"
            />
          </label>
          {isSignUp && (
            <p id="password-hint" className="-mt-3 text-base text-text-muted">
              At least {MIN_PASSWORD} characters.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-surface-alt px-4 py-3 text-lg">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-surface-neutral px-4 py-3 text-lg">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !email || !password}
            className="rounded-lg bg-accent px-6 py-3 text-lg font-semibold text-on-accent hover:opacity-90 disabled:opacity-60"
          >
            {busy ? 'Please wait…' : isSignUp ? 'Sign up' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-lg">
          {isSignUp ? 'Already have an account?' : 'New to Chopz?'}{' '}
          <button
            type="button"
            onClick={switchMode}
            className="font-semibold underline underline-offset-4"
          >
            {isSignUp ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </div>
    </main>
  )
}
