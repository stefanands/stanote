import { create } from 'zustand'
import { useUi } from './ui'

/** Terminal ouvert pendant la session : il apparaît dans la liste des fils,
 *  mais rien n'en est gardé au-delà de la fermeture de l'app. */
export interface TerminalEntry {
  id: string
  /** numéro affiché (« Terminal 2 ») */
  n: number
  createdAt: number
}

interface TerminalsState {
  list: TerminalEntry[]
  /** terminal montré quand la discussion est en mode terminal */
  activeId: string | null
  /** ouvre un nouveau terminal et l'affiche */
  add: () => string
  /** affiche un terminal existant */
  select: (id: string) => void
  /** retire un terminal ; le shell est arrêté par l'appelant */
  remove: (id: string) => void
  /** passe en mode terminal sur le terminal actif, ou en ouvre un */
  show: () => void
}

let counter = 0

export const useTerminals = create<TerminalsState>((set, get) => ({
  list: [],
  activeId: null,

  add: () => {
    const n = ++counter
    const entry: TerminalEntry = { id: `term-${n}`, n, createdAt: Date.now() }
    set((s) => ({ list: [...s.list, entry], activeId: entry.id }))
    useUi.getState().revealPanel('terminal')
    return entry.id
  },

  select: (id) => {
    if (!get().list.some((e) => e.id === id)) return
    set({ activeId: id })
    useUi.getState().revealPanel('terminal')
  },

  remove: (id) => {
    const { list, activeId } = get()
    const i = list.findIndex((e) => e.id === id)
    if (i < 0) return
    const rest = list.filter((e) => e.id !== id)
    const next = activeId === id ? (rest[Math.min(i, rest.length - 1)]?.id ?? null) : activeId
    set({ list: rest, activeId: next })
    // Plus aucun terminal : la discussion revient à l'assistant.
    if (rest.length === 0 && useUi.getState().panelMode === 'terminal') {
      useUi.getState().setPanelMode('assistant')
    }
  },

  show: () => {
    const { activeId, list } = get()
    if (activeId && list.some((e) => e.id === activeId)) {
      useUi.getState().revealPanel('terminal')
    } else {
      get().add()
    }
  }
}))
