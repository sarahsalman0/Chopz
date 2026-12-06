import { useCounterStore } from './stores/useCounterStore'

function App() {
  const count = useCounterStore((state) => state.count)
  const increment = useCounterStore((state) => state.increment)

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 p-8 text-slate-900">
      <h1 className="text-4xl font-bold tracking-tight">Chopz</h1>
      <p className="text-lg text-slate-600">Your AI hair-cutting coach.</p>
      <button
        type="button"
        onClick={increment}
        className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-700"
      >
        Count is {count}
      </button>
    </main>
  )
}

export default App
