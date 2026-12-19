import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import type {
  LoginState,
  ProviderInfo,
  SessionRestore,
  ThreadMessage,
  ThreadMeta,
  Tier
} from '../../shared/types'
import { useWorkspace } from './workspace'

/** Message d'un fil ('tool' : trace d'activité, traduite à l'affichage). */
export type AssistantMessage = ThreadMessage

/** Fil de conversation, attaché à un fournisseur et à un dossier. Il est
 *  conservé sur le disque et repris au lancement suivant. Chaque fournisseur
 *  a son fil courant : passer de Claude à Mistral puis revenir retrouve le fil
 *  de Claude là où on l'avait laissé. */
export interface Thread extends ThreadMeta {
  messages: AssistantMessage[]
  /** messages relus depuis le disque (un fil listé ne l'est qu'à l'ouverture) */
  loaded: boolean
  busy: boolean
  /** outil en cours d'utilisation (Edit, Bash…), pour la ligne d'état */
  currentTool: string | null
}

const EMPTY_THREAD: Thread = {
  id: '',
  providerId: '',
  cwd: '',
  title: '',
  createdAt: 0,
  updatedAt: 0,
  messages: [],
  loaded: true,
  busy: false,
  currentTool: null
}

/** Identifiant de fil : unique et utilisable comme nom de fichier. */
const newThreadId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** Titre d'un fil : la première ligne de son premier message, raccourcie. */
function titleFrom(prompt: string): string {
  const line = prompt.trim().split('\n')[0].replace(/\s+/g, ' ')
  return line.length > 48 ? line.slice(0, 47).trimEnd() + '…' : line
}

/* Préférences de l'utilisateur sur cette machine (fournisseur, gamme) :
   localStorage suffit. Lecture et écriture protégées, le stockage pouvant être
   indisponible. */
const CHOICE_KEY = 'stanote:assistant'
const TIER_KEY = 'stanote:tier'

function readPref(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function savePref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // préférence perdue au prochain lancement, sans conséquence
  }
}

const TIERS: Tier[] = ['fast', 'standard', 'reasoning']
const storedTier = readPref(TIER_KEY)
const initialTier: Tier = TIERS.includes(storedTier as Tier) ? (storedTier as Tier) : 'standard'

export const isInstalled = (p: ProviderInfo): boolean => p.status !== 'missing'

/** Gamme réellement utilisée : celle choisie si le fournisseur la propose,
 *  sinon la standard (que tous proposent). */
export const effectiveTier = (p: ProviderInfo | null, tier: Tier): Tier =>
  p && p.tiers[tier] ? tier : 'standard'

/** Fournisseur à brancher d'office : le dernier choisi s'il est toujours
 *  installé, sinon le seul installé. Plusieurs installés et aucun choix
 *  mémorisé : null, l'utilisateur choisit. */
function pickActive(list: ProviderInfo[]): string | null {
  const remembered = readPref(CHOICE_KEY)
  if (remembered && list.some((p) => p.id === remembered && isInstalled(p))) return remembered
  const installed = list.filter(isInstalled)
  return installed.length === 1 ? installed[0].id : null
}

interface AssistantState {
  /** fournisseurs connus et leur état ; null = détection pas encore faite */
  providers: ProviderInfo[] | null
  /** fournisseur branché ; null = aucun (écran de choix) */
  activeId: string | null
  /** écran de choix rouvert à la demande, alors qu'un fournisseur est branché */
  picking: boolean
  /** fils connus : ceux du dossier ouvert, et ceux qui travaillent encore ailleurs */
  threads: Record<string, Thread>
  /** fil courant de chaque fournisseur */
  current: Record<string, string>
  /** gamme choisie : tâche simple, complexe, ou raisonnement */
  tier: Tier
  /** connexions conduites par Stanote, par fournisseur */
  login: Record<string, LoginState>
  /** lance la connexion sans terminal (page ouverte dans le navigateur) */
  startLogin: (id: string) => void
  /** transmet le code affiché par la page de connexion */
  submitLoginCode: (id: string, code: string) => Promise<boolean>
  cancelLogin: (id: string) => void
  /** (re)détecte les fournisseurs : installés ? connectés ? */
  refresh: () => Promise<void>
  choose: (id: string) => void
  setPicking: (picking: boolean) => void
  setTier: (tier: Tier) => void
  /** `mentions` : ids des fils cités (« @titre »), joints pour contexte */
  send: (prompt: string, mentions?: string[]) => void
  cancel: () => void
  /** relit la liste des fils du dossier ouvert */
  loadThreads: () => Promise<void>
  /** ouvre un fil (et branche son fournisseur) */
  selectThread: (id: string) => Promise<void>
  /** nouveau fil avec le fournisseur branché : il naîtra au premier message */
  newThread: () => void
  /** commence un fil neuf avec ce fournisseur (menu « + » de la liste) */
  startThread: (providerId: string) => void
  renameThread: (id: string, title: string) => void
  deleteThread: (id: string) => void
}

export const useAssistant = create<AssistantState>((set, get) => ({
  providers: null,
  activeId: null,
  picking: false,
  threads: {},
  current: {},
  tier: initialTier,
  login: {},

  startLogin: (id) => {
    setLogin(id, { phase: 'starting' })
    void window.stancode.assistant.login(id)
  },

  submitLoginCode: async (id, code) => {
    const ok = await window.stancode.assistant.loginCode(id, code)
    const state = get().login[id]
    if (ok && state?.phase === 'waiting') setLogin(id, { ...state, codeSent: true })
    return ok
  },

  cancelLogin: (id) => {
    void window.stancode.assistant.loginCancel(id)
    setLogin(id, { phase: 'idle' })
  },

  refresh: async () => {
    const providers = await window.stancode.assistant.providers()
    const current = get().activeId
    // On garde le fournisseur en cours tant qu'il est installé : une
    // revérification ne doit pas couper une conversation.
    const keep = current !== null && providers.some((p) => p.id === current && isInstalled(p))
    const activeId = keep ? current : pickActive(providers)
    set({ providers, activeId })
    if (activeId) void adoptLatest(activeId)
  },

  // Changer de fournisseur ne touche à aucun fil : chacun garde le sien.
  choose: (id) => {
    savePref(CHOICE_KEY, id)
    set({ activeId: id, picking: false })
    void adoptLatest(id)
  },

  setPicking: (picking) => set({ picking }),

  setTier: (tier) => {
    savePref(TIER_KEY, tier)
    set({ tier })
  },

  send: (prompt, mentions = []) => {
    const { activeId, providers, tier } = get()
    const cwd = useWorkspace.getState().rootPath
    const provider = providers?.find((p) => p.id === activeId) ?? null
    if (!activeId || !provider || !cwd || !prompt.trim()) return
    const threadId = ensureCurrentThread(activeId, cwd)
    const thread = threadOf(threadId)
    if (thread.busy || !thread.loaded) return
    const restore = restoreOf(thread)
    updateThread(threadId, (t) => ({
      messages: [...t.messages, { role: 'user', text: prompt }],
      busy: true,
      currentTool: null,
      title: t.title || titleFrom(prompt),
      updatedAt: Date.now()
    }))
    persist(threadId)
    void (async () => {
      // Le fil n'affiche que le message tapé ; l'assistant reçoit en plus le
      // contenu des fils cités, placé après pour qu'un « /skill » reste en tête.
      const context = await mentionContext(mentions.filter((id) => id !== threadId))
      void window.stancode.assistant.send(
        threadId,
        activeId,
        context ? `${prompt}\n\n${context}` : prompt,
        thread.cwd,
        effectiveTier(provider, tier),
        restore
      )
    })()
  },

  cancel: () => {
    const { activeId, current } = get()
    const threadId = activeId ? current[activeId] : undefined
    if (threadId) void window.stancode.assistant.cancel(threadId)
  },

  loadThreads: async () => {
    const root = useWorkspace.getState().rootPath
    if (!root) return
    const metas = await window.stancode.threads.list(root)
    if (useWorkspace.getState().rootPath !== root) return // dossier changé entre-temps
    // Un fil déjà en mémoire est plus frais que sa copie sur le disque.
    set((s) => {
      const threads = { ...s.threads }
      for (const meta of metas) {
        if (!threads[meta.id]) {
          threads[meta.id] = { ...meta, messages: [], loaded: false, busy: false, currentTool: null }
        }
      }
      return { threads }
    })
    const { activeId } = get()
    if (activeId) await adoptLatest(activeId)
  },

  selectThread: async (id) => {
    const thread = get().threads[id]
    if (!thread) return
    savePref(CHOICE_KEY, thread.providerId)
    set((s) => ({
      activeId: thread.providerId,
      picking: false,
      current: { ...s.current, [thread.providerId]: id }
    }))
    await ensureLoaded(id)
  },

  newThread: () => {
    const { activeId } = get()
    if (!activeId) return
    set((s) => {
      const { [activeId]: _dropped, ...rest } = s.current
      return { current: rest }
    })
  },

  startThread: (providerId) => {
    savePref(CHOICE_KEY, providerId)
    set((s) => {
      const { [providerId]: _dropped, ...rest } = s.current
      return { activeId: providerId, picking: false, current: rest }
    })
  },

  renameThread: (id, title) => {
    const value = title.trim().replace(/\s+/g, ' ')
    if (!value || !get().threads[id]) return
    updateThread(id, () => ({ title: value }))
    persist(id)
  },

  // Le fil disparaît de la liste et du disque ; une réponse en cours est coupée.
  deleteThread: (id) => {
    void window.stancode.assistant.dispose(id)
    void window.stancode.threads.delete(id)
    clearTimeout(saveTimers.get(id))
    saveTimers.delete(id)
    set((s) => {
      const { [id]: _dropped, ...threads } = s.threads
      const current = Object.fromEntries(Object.entries(s.current).filter(([, t]) => t !== id))
      return { threads, current }
    })
  }
}))

function threadOf(id: string): Thread {
  return useAssistant.getState().threads[id] ?? EMPTY_THREAD
}

/** Fil courant du fournisseur, créé s'il n'existe pas encore. */
function ensureCurrentThread(providerId: string, cwd: string): string {
  const { current, threads } = useAssistant.getState()
  const existing = current[providerId]
  if (existing && threads[existing]) return existing
  const id = newThreadId()
  const now = Date.now()
  const thread: Thread = { ...EMPTY_THREAD, id, providerId, cwd, createdAt: now, updatedAt: now }
  useAssistant.setState((s) => ({
    threads: { ...s.threads, [id]: thread },
    current: { ...s.current, [providerId]: id }
  }))
  return id
}

/** Met à jour un fil existant ; un événement pour un fil oublié est ignoré. */
function updateThread(id: string, fn: (t: Thread) => Partial<Thread>): void {
  const thread = useAssistant.getState().threads[id]
  if (!thread) return
  useAssistant.setState((s) => ({ threads: { ...s.threads, [id]: { ...thread, ...fn(thread) } } }))
}

/** Relit les messages d'un fil listé, à sa première ouverture. */
async function ensureLoaded(id: string): Promise<void> {
  if (threadOf(id).loaded) return
  const stored = await window.stancode.threads.load(id)
  updateThread(id, (t) =>
    t.loaded ? {} : { messages: stored?.messages ?? [], resumeId: t.resumeId ?? stored?.resumeId, loaded: true }
  )
}

/** Sans fil courant, un fournisseur reprend son fil le plus récent du dossier. */
async function adoptLatest(providerId: string): Promise<void> {
  const { current, threads } = useAssistant.getState()
  if (current[providerId] && threads[current[providerId]]) return
  const root = useWorkspace.getState().rootPath
  const latest = Object.values(threads)
    .filter((t) => t.providerId === providerId && t.cwd === root)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0]
  if (!latest) return
  useAssistant.setState((s) => ({ current: { ...s.current, [providerId]: latest.id } }))
  await ensureLoaded(latest.id)
}

/** Taille maximale du contenu joint pour un fil cité (on garde la fin). */
const MENTION_CHARS = 8000

/** Contenu des fils cités, joint au message envoyé à l'assistant. */
async function mentionContext(ids: string[]): Promise<string> {
  if (ids.length === 0) return ''
  const { threads, providers } = useAssistant.getState()
  const parts: string[] = []
  for (const id of ids) {
    const known = threads[id]
    const stored = known?.loaded ? known : await window.stancode.threads.load(id)
    if (!stored) continue
    const name = providers?.find((p) => p.id === stored.providerId)?.name ?? stored.providerId
    let body = stored.messages
      .filter((m) => m.role !== 'tool' && m.text.trim())
      .map((m) => `${m.role === 'user' ? 'Utilisateur' : name} : ${m.text.trim()}`)
      .join('\n\n')
    if (body.length > MENTION_CHARS) body = `[…]\n${body.slice(-MENTION_CHARS)}`
    const date = new Date(stored.updatedAt).toLocaleDateString('fr-FR')
    parts.push(`<fil titre="${stored.title.replace(/"/g, "'")}" assistant="${name}" date="${date}">\n${body}\n</fil>`)
  }
  if (parts.length === 0) return ''
  return [
    "Fils cités par l'utilisateur avec @ (autres conversations de ce dossier), joints pour contexte :",
    ...parts
  ].join('\n\n')
}

/** Nombre de messages redonnés à un fournisseur sans reprise native. */
const HISTORY_LIMIT = 40

/** De quoi reprendre le fil si sa session n'existe plus (Stanote relancé). */
function restoreOf(thread: Thread): SessionRestore | undefined {
  if (thread.resumeId) return { resumeId: thread.resumeId }
  const history = thread.messages
    .filter((m): m is AssistantMessage & { role: 'user' | 'assistant' } => m.role !== 'tool')
    .slice(-HISTORY_LIMIT)
    .map((m) => ({ role: m.role, text: m.text }))
  return history.length > 0 ? { history } : undefined
}

/* Sauvegarde d'un fil, regroupée : plusieurs changements rapprochés ne
   donnent qu'une écriture. Un fil vide n'est pas enregistré. */
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>()

function persist(id: string): void {
  clearTimeout(saveTimers.get(id))
  saveTimers.set(
    id,
    setTimeout(() => {
      saveTimers.delete(id)
      const t = useAssistant.getState().threads[id]
      if (!t || !t.loaded || t.messages.length === 0) return
      void window.stancode.threads.save({
        id: t.id,
        providerId: t.providerId,
        cwd: t.cwd,
        title: t.title,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        ...(t.resumeId ? { resumeId: t.resumeId } : {}),
        messages: t.messages
      })
    }, 300)
  )
}

/** Fournisseur branché, avec son état. */
export function useActiveProvider(): ProviderInfo | null {
  return useAssistant((s) => s.providers?.find((p) => p.id === s.activeId) ?? null)
}

/** Fil courant du fournisseur branché. */
export function useActiveThread(): Thread {
  return useAssistant(
    (s) => (s.activeId && s.current[s.activeId] && s.threads[s.current[s.activeId]]) || EMPTY_THREAD
  )
}

/** Fils du dossier ouvert, du plus récent au plus ancien. */
export function useThreadList(): Thread[] {
  const root = useWorkspace((s) => s.rootPath)
  return useAssistant(
    useShallow((s) =>
      Object.values(s.threads)
        .filter((t) => t.cwd === root && (t.messages.length > 0 || !t.loaded))
        .sort((a, b) => b.updatedAt - a.updatedAt)
    )
  )
}

function setLogin(id: string, state: LoginState): void {
  useAssistant.setState((s) => ({ login: { ...s.login, [id]: state } }))
}

const IDLE_LOGIN: LoginState = { phase: 'idle' }

/** Connexion du fournisseur branché. */
export function useActiveLogin(): LoginState {
  return useAssistant((s) => (s.activeId && s.login[s.activeId]) || IDLE_LOGIN)
}

/* Avancement des connexions. Une connexion réussie revérifie les
   fournisseurs : le bandeau disparaît de lui-même. */
window.stancode.assistant.onLogin(({ providerId, state }) => {
  setLogin(providerId, state)
  if (state.phase === 'done') {
    void useAssistant.getState().refresh()
    setLogin(providerId, IDLE_LOGIN)
  } else if (state.phase === 'cancelled') {
    setLogin(providerId, IDLE_LOGIN)
  }
})

/** Met à jour l'état d'un fournisseur après un échec révélateur. */
function markStatus(id: string, status: ProviderInfo['status']): void {
  const { providers } = useAssistant.getState()
  if (!providers) return
  useAssistant.setState({
    providers: providers.map((p) => (p.id === id ? { ...p, status } : p))
  })
}

/* Changer de dossier : chaque fil garde le dossier où il est né. On quitte
   les fils courants (ils restent sur le disque, et ceux qui travaillent encore
   finissent leur réponse), puis on liste ceux du nouveau dossier. */
let lastRoot = useWorkspace.getState().rootPath
useWorkspace.subscribe((s) => {
  if (s.rootPath === lastRoot) return
  lastRoot = s.rootPath
  useAssistant.setState((st) => ({
    current: {},
    threads: Object.fromEntries(
      Object.entries(st.threads).filter(([, t]) => t.busy || t.cwd === s.rootPath)
    )
  }))
  void useAssistant.getState().loadThreads()
})

/* Flux d'événements du main, rangés dans le fil qui les a demandés, même
 * s'il n'est plus affiché. Le texte arrive par morceaux, agrégés dans le
 * dernier message assistant (créé au premier morceau du tour). */
window.stancode.assistant.onEvent(({ threadId, event }) => {
  const providerId = threadOf(threadId).providerId
  if (!providerId) return // fil supprimé entre-temps
  if (event.type === 'delta') {
    updateThread(threadId, (t) => {
      const last = t.messages[t.messages.length - 1]
      if (last && last.role === 'assistant') {
        const messages = [...t.messages]
        messages[messages.length - 1] = { ...last, text: last.text + event.text }
        return { messages, currentTool: null }
      }
      return {
        messages: [...t.messages, { role: 'assistant', text: event.text }],
        currentTool: null
      }
    })
  } else if (event.type === 'tool') {
    updateThread(threadId, (t) => ({
      currentTool: event.name,
      messages: [
        ...t.messages,
        { role: 'tool', text: event.name, ...(event.detail ? { detail: event.detail } : {}) }
      ]
    }))
  } else if (event.type === 'resume') {
    updateThread(threadId, () => ({ resumeId: event.id }))
    persist(threadId)
  } else if (event.type === 'done') {
    updateThread(threadId, () => ({ busy: false, currentTool: null, updatedAt: Date.now() }))
    persist(threadId)
  } else if (event.type === 'error') {
    updateThread(threadId, () => ({ busy: false, currentTool: null, updatedAt: Date.now() }))
    if (event.message === 'not-found') {
      markStatus(providerId, 'missing')
    } else if (event.message === 'not-authenticated' || event.message === 'no-response') {
      markStatus(providerId, 'needs-login')
    } else if (event.message === 'needs-setup') {
      markStatus(providerId, 'needs-setup')
    } else if (event.message !== 'cancelled') {
      updateThread(threadId, (t) => ({
        messages: [...t.messages, { role: 'assistant', text: `⚠︎ ${event.message}` }]
      }))
    }
    persist(threadId)
  }
})

// Premier lancement : le dossier restauré a peut-être déjà ses fils.
void useAssistant.getState().loadThreads()
