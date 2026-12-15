import { useEffect } from 'react'
import { AuthScreen } from './features/auth/AuthScreen'
import { HomeScreen } from './features/home/HomeScreen'
import { useAuthStore } from './stores/useAuthStore'

function App() {
  const status = useAuthStore((s) => s.status)
  const init = useAuthStore((s) => s.init)

  useEffect(() => init(), [init])

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg text-lg text-text-muted">
        Loading…
      </main>
    )
  }
  return status === 'signed-in' ? <HomeScreen /> : <AuthScreen />
}

export default App
