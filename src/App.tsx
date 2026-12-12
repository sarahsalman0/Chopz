import { useCounterStore } from './stores/useCounterStore'

function App() {
  const count = useCounterStore((state) => state.count)
  const increment = useCounterStore((state) => state.increment)

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg p-8 text-text">
      <h1 className="text-4xl font-bold tracking-tight">Chopz</h1>
      <p className="text-lg text-text-muted">Your AI hair-cutting coach.</p>
      <button
        type="button"
        onClick={increment}
        className="rounded-lg bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90"
      >
        Count is {count}
      </button>
    </main>
  )
}

export default App
