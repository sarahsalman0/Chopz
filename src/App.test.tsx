import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { useAuthStore } from './stores/useAuthStore'

type AuthCallback = (event: string, session: unknown) => void

const auth = vi.hoisted(() => ({
  listener: null as AuthCallback | null,
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('./lib/supabase', () => ({ supabase: { auth } }))

const session = { user: { email: 'sam@example.com' } }

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ status: 'loading', session: null })
  auth.getSession.mockResolvedValue({ data: { session: null } })
  auth.onAuthStateChange.mockImplementation((cb: AuthCallback) => {
    auth.listener = cb
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  auth.signOut.mockResolvedValue({ error: null })
})

async function fillForm(email: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  return user
}

describe('App auth', () => {
  it('shows the log in form when signed out', async () => {
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it('shows home when a saved session exists, and logs out', async () => {
    auth.getSession.mockResolvedValue({ data: { session } })
    render(<App />)
    expect(await screen.findByText(/signed in as sam@example.com/i)).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }))
    expect(auth.signOut).toHaveBeenCalled()
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it('logs in with email and password', async () => {
    auth.signInWithPassword.mockImplementation(async () => {
      auth.listener?.('SIGNED_IN', session)
      return { error: null }
    })
    render(<App />)
    await screen.findByRole('heading', { name: 'Log in' })
    const user = await fillForm('sam@example.com', 'secret123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'sam@example.com',
      password: 'secret123',
    })
    expect(await screen.findByRole('heading', { name: 'Welcome to Chopz' })).toBeInTheDocument()
  })

  it('shows the error when log in fails', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    render(<App />)
    await screen.findByRole('heading', { name: 'Log in' })
    const user = await fillForm('sam@example.com', 'wrongpass')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
  })

  it('signs up and asks to confirm the email when no session comes back', async () => {
    auth.signUp.mockResolvedValue({ data: { user: {}, session: null }, error: null })
    render(<App />)
    await screen.findByRole('heading', { name: 'Log in' })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create an account' }))
    const user = await fillForm('new@example.com', 'longenough')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))

    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.com', password: 'longenough' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(/check new@example.com/i)
  })

  it('rejects a short password on sign up without calling Supabase', async () => {
    render(<App />)
    await screen.findByRole('heading', { name: 'Log in' })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Create an account' }))
    const user = await fillForm('new@example.com', 'short')
    await user.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i)
    expect(auth.signUp).not.toHaveBeenCalled()
  })

  it('reacts to sign-out from another tab', async () => {
    auth.getSession.mockResolvedValue({ data: { session } })
    render(<App />)
    await screen.findByRole('heading', { name: 'Welcome to Chopz' })
    act(() => auth.listener?.('SIGNED_OUT', null))
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
})
