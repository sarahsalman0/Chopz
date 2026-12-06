import { create } from 'zustand'

type CounterState = {
  count: number
  increment: () => void
  reset: () => void
}

// Example store. Replace or delete once real feature stores exist.
export const useCounterStore = create<CounterState>((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  reset: () => set({ count: 0 }),
}))
