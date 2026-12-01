import { create } from 'zustand'

interface UIState {
  activeNoteId: string | null
  view: 'editor' | 'graph'
  theme: 'light' | 'dark'
  setActiveNote: (id: string | null) => void
  setView: (view: 'editor' | 'graph') => void
  toggleTheme: () => void
}

export const useUIStore = create<UIState>((set) => ({
  activeNoteId: null,
  view: 'editor',
  theme: 'light',
  setActiveNote: (activeNoteId) => set({ activeNoteId }),
  setView: (view) => set({ view }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
}))
