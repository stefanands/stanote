export interface TreeNode {
  name: string
  path: string
  type: 'file' | 'dir'
  children?: TreeNode[]
}

export interface WorkspaceInfo {
  root: string
  name: string
  tree: TreeNode[]
}

export interface SearchMatch {
  /** chemin absolu du fichier */
  file: string
  line: number
  text: string
}

/** Événement d'un assistant vers l'interface : identique pour tous les
 *  fournisseurs, c'est ce qui permet au panneau d'ignorer lequel est branché.
 *  Erreurs normalisées : 'not-found', 'not-authenticated', 'needs-setup',
 *  'no-response', 'cancelled' ; tout autre message est affiché tel quel. */
export type AssistantEvent =
  | { type: 'delta'; text: string }
  | { type: 'tool'; name: string; detail?: string }
  | { type: 'done'; isError: boolean }
  | { type: 'error'; message: string }
  /** identifiant de reprise appris du fournisseur, à garder avec le fil */
  | { type: 'resume'; id: string }

/** 'agent' : lit et modifie les fichiers du dossier lui-même.
 *  'chat'  : ne voit que le texte qu'on lui envoie. */
export type AssistantKind = 'agent' | 'chat'

/** État d'un fournisseur sur cette machine. 'unknown' : impossible de savoir
 *  s'il est connecté (on le laisse essayer). 'needs-setup' : installé mais pas
 *  utilisable en l'état (service arrêté, aucun modèle…), voir setupHint. */
export type ProviderStatus = 'ready' | 'needs-login' | 'needs-setup' | 'missing' | 'unknown'

/** Gamme de modèle choisie par l'utilisateur, traduite par chaque fournisseur
 *  en modèle et/ou niveau d'effort : tâche simple, tâche complexe, raisonnement. */
export type Tier = 'fast' | 'standard' | 'reasoning'

export interface ProviderInfo {
  id: string
  name: string
  kind: AssistantKind
  status: ProviderStatus
  /** commande à lancer au terminal pour se connecter, s'il y en a une */
  loginCommand?: string
  /** Stanote sait conduire la connexion lui-même, sans terminal */
  canLogin?: boolean
  /** commande qui rend le fournisseur utilisable, quand status = 'needs-setup' */
  setupHint?: string
  /** gammes proposées, avec ce qu'elles désignent (affiché en infobulle) */
  tiers: Partial<Record<Tier, string>>
}

/** Message d'un fil. 'tool' : trace d'activité, text = nom de l'outil
 *  (Edit, Bash…), detail = sa cible (fichier, commande…). */
export interface ThreadMessage {
  role: 'user' | 'assistant' | 'tool'
  text: string
  detail?: string
}

/** Ce qui décrit un fil sans ses messages : de quoi le lister. */
export interface ThreadMeta {
  id: string
  providerId: string
  /** dossier de travail du fil, celui ouvert à sa création */
  cwd: string
  title: string
  createdAt: number
  updatedAt: number
  /** identifiant de reprise chez le fournisseur (session Claude, fil Codex…) */
  resumeId?: string
}

export interface StoredThread extends ThreadMeta {
  messages: ThreadMessage[]
}

/** De quoi reprendre un fil après un redémarrage : l'identifiant de reprise
 *  du fournisseur s'il en a un, sinon l'historique à lui redonner. */
export interface SessionRestore {
  resumeId?: string
  history?: { role: 'user' | 'assistant'; text: string }[]
}

/** Avancement d'une connexion conduite par Stanote. 'waiting' : la page de
 *  connexion est ouverte ; `needsCode` si elle affiche un code à recopier.
 *  Erreurs : 'not-found', 'start-failed', 'unsupported', ou le dernier
 *  message du CLI. */
export type LoginState =
  | { phase: 'idle' }
  | { phase: 'starting' }
  | { phase: 'waiting'; url: string; needsCode: boolean; codeSent?: boolean }
  | { phase: 'done' }
  | { phase: 'cancelled' }
  | { phase: 'error'; message: string }

/** État partagé de la radio (source de vérité dans le processus principal).
 *  `isOwner` est propre à chaque fenêtre : seule la porteuse émet le son. */
export interface RadioState {
  /** null = aucune station encore choisie (avant le seed de la 1re fenêtre) */
  index: number | null
  isPlaying: boolean
  isOwner: boolean
}

/** Skill ou commande qu'un assistant sait invoquer en tête de message. */
export interface SkillInfo {
  name: string
  description?: string
}

/** Skills d'un assistant, avec le signe qui les invoque (« / » ou « $ »). */
export interface SkillList {
  prefix: '/' | '$'
  items: SkillInfo[]
}
