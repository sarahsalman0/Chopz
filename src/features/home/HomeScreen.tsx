import { useAuthStore } from '../../stores/useAuthStore'

export function HomeScreen() {
  const email = useAuthStore((s) => s.session?.user.email)
  const logOut = useAuthStore((s) => s.logOut)

  return (
    <main className="min-h-screen bg-bg text-text">
      <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-4">
        <span className="text-2xl font-bold tracking-tight">Chopz</span>
        <button
          type="button"
          onClick={() => void logOut()}
          className="rounded-lg bg-accent-alt px-5 py-2 text-lg font-semibold text-on-accent-alt hover:opacity-90"
        >
          Log out
        </button>
      </header>
      <section className="mx-auto flex max-w-2xl flex-col gap-4 p-8">
        <h1 className="text-4xl font-bold tracking-tight">Welcome to Chopz</h1>
        <p className="text-lg text-text-muted">You're signed in as {email}.</p>
        <p className="text-lg">Haircut tutorials and the learning course are coming soon.</p>
      </section>
    </main>
  )
}
