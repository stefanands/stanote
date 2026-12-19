import { create } from 'zustand'

/** Disposition unique en trois colonnes : la barre (fils et fichiers), la
 *  discussion au centre, les notes. Seul change le côté de la barre, les notes
 *  prenant l'autre. */
export type Layout = 'left' | 'right'

/** Mode du panneau central : l'assistant (par défaut) ou le terminal. */
export type PanelMode = 'assistant' | 'terminal'

function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // préférence perdue au prochain lancement, sans conséquence
  }
}

const LAYOUT_KEY = 'stanote:sidebarSide'
const DISCUSSION_KEY = 'stanote:showDiscussion'
/* Le dernier mode choisi est retenu : un habitué du terminal le retrouve. */
const MODE_KEY = 'stanote:panelMode'

interface UiState {
  sidebarView: 'files' | 'search'
  quickOpen: boolean
  /** barre chercher/remplacer dans la note (Cmd+F) */
  findOpen: boolean
  /** sélecteur de note à lier (Cmd+K) */
  linkPicker: boolean
  /** nom d'une nouvelle note à créer et lier (« / » → Nouvelle note) */
  newNote: boolean
  layout: Layout
  /** discussion (colonne centrale) affichée */
  showDiscussion: boolean
  panelMode: PanelMode
  setSidebarView: (view: 'files' | 'search') => void
  setQuickOpen: (open: boolean) => void
  setFindOpen: (open: boolean) => void
  setLinkPicker: (open: boolean) => void
  setNewNote: (open: boolean) => void
  setLayout: (layout: Layout) => void
  setShowDiscussion: (show: boolean) => void
  setPanelMode: (mode: PanelMode) => void
  /** affiche la discussion dans ce mode (choix d'un fil ou d'un terminal) */
  revealPanel: (mode: PanelMode) => void
  revealAssistant: () => void
}

export const useUi = create<UiState>((set) => ({
  sidebarView: 'files',
  quickOpen: false,
  findOpen: false,
  linkPicker: false,
  newNote: false,
  layout: readPref(LAYOUT_KEY) === 'right' ? 'right' : 'left',
  showDiscussion: readPref(DISCUSSION_KEY) !== 'false',
  panelMode: readPref(MODE_KEY) === 'terminal' ? 'terminal' : 'assistant',
  setSidebarView: (sidebarView) => set({ sidebarView }),
  setQuickOpen: (quickOpen) => set({ quickOpen }),
  setFindOpen: (findOpen) => set({ findOpen }),
  setLinkPicker: (linkPicker) => set({ linkPicker }),
  setNewNote: (newNote) => set({ newNote }),
  setLayout: (layout) => {
    writePref(LAYOUT_KEY, layout)
    set({ layout })
  },
  setShowDiscussion: (showDiscussion) => {
    writePref(DISCUSSION_KEY, String(showDiscussion))
    set({ showDiscussion })
  },
  setPanelMode: (panelMode) => {
    writePref(MODE_KEY, panelMode)
    set({ panelMode })
  },
  revealPanel: (panelMode) => {
    writePref(DISCUSSION_KEY, 'true')
    writePref(MODE_KEY, panelMode)
    set({ showDiscussion: true, panelMode })
  },
  revealAssistant: () => useUi.getState().revealPanel('assistant')
}))
