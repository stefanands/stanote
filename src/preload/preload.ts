import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import type {
  AssistantEvent,
  LoginState,
  ProviderInfo,
  ProviderStatus,
  RadioState,
  SearchMatch,
  SessionRestore,
  SkillList,
  StoredThread,
  ThreadMeta,
  Tier,
  TreeNode,
  WorkspaceInfo
} from '../shared/types'

function on<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: IpcRendererEvent, payload: T): void => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.off(channel, listener)
}

// Arguments injectés par le main pour cette fenêtre précise.
const isNewWindow = process.argv.includes('--stanote-new')
const openArg = process.argv.find((a) => a.startsWith('--stanote-open='))
const openTarget = openArg ? openArg.slice('--stanote-open='.length) : null

const api = {
  platform: process.platform,
  isNewWindow,
  openTarget,
  /** Chemin absolu d'un fichier glissé depuis le Finder. */
  getPathForFile: (file: File): string => {
    try {
      return webUtils.getPathForFile(file)
    } catch {
      return ''
    }
  },
  onMenuAction: (cb: (action: string) => void): (() => void) => on<string>('menu:action', cb),
  setLocale: (locale: 'fr' | 'en'): void => {
    ipcRenderer.send('app:setLocale', locale)
  },
  search: {
    query: (root: string, query: string): Promise<SearchMatch[]> =>
      ipcRenderer.invoke('search:query', root, query)
  },
  /** Assistants (Claude…) : les conversations sont désignées par l'id de leur fil. */
  assistant: {
    providers: (): Promise<ProviderInfo[]> => ipcRenderer.invoke('assistant:providers'),
    status: (id: string): Promise<ProviderStatus> => ipcRenderer.invoke('assistant:status', id),
    skills: (id: string, cwd: string): Promise<SkillList> =>
      ipcRenderer.invoke('assistant:skills', id, cwd),
    /** Envoie un message dans un fil ; le fil est créé à la première demande. */
    send: (
      threadId: string,
      providerId: string,
      prompt: string,
      cwd: string,
      tier: Tier,
      restore?: SessionRestore
    ): Promise<void> =>
      ipcRenderer.invoke('assistant:send', threadId, providerId, prompt, cwd, tier, restore),
    cancel: (threadId: string): Promise<void> => ipcRenderer.invoke('assistant:cancel', threadId),
    /** Oublie la session d'un fil (nouvelle conversation, fil supprimé). */
    dispose: (threadId: string): Promise<void> => ipcRenderer.invoke('assistant:dispose', threadId),
    onEvent: (cb: (msg: { threadId: string; event: AssistantEvent }) => void): (() => void) =>
      on<{ threadId: string; event: AssistantEvent }>('assistant:event', cb),
    /** Connexion sans terminal : ouvre la page du fournisseur, suit l'avancement. */
    login: (providerId: string): Promise<void> => ipcRenderer.invoke('assistant:login', providerId),
    /** Code affiché par la page de connexion ; faux si refusé. */
    loginCode: (providerId: string, code: string): Promise<boolean> =>
      ipcRenderer.invoke('assistant:loginCode', providerId, code),
    loginCancel: (providerId: string): Promise<void> =>
      ipcRenderer.invoke('assistant:loginCancel', providerId),
    onLogin: (cb: (msg: { providerId: string; state: LoginState }) => void): (() => void) =>
      on<{ providerId: string; state: LoginState }>('assistant:login', cb)
  },
  /** Fils de conversation conservés entre deux lancements. */
  threads: {
    list: (cwd: string): Promise<ThreadMeta[]> => ipcRenderer.invoke('threads:list', cwd),
    load: (id: string): Promise<StoredThread | null> => ipcRenderer.invoke('threads:load', id),
    save: (thread: StoredThread): Promise<void> => ipcRenderer.invoke('threads:save', thread),
    delete: (id: string): Promise<void> => ipcRenderer.invoke('threads:delete', id)
  },
  radio: {
    getState: (): Promise<RadioState> => ipcRenderer.invoke('radio:getState'),
    seed: (index: number): void => {
      ipcRenderer.send('radio:seed', index)
    },
    play: (index?: number): void => {
      ipcRenderer.send('radio:play', index)
    },
    pause: (): void => {
      ipcRenderer.send('radio:pause')
    },
    onState: (cb: (state: RadioState) => void): (() => void) => on<RadioState>('radio:state', cb)
  },
  /** Windows : accorde les contrôles natifs en surimpression au thème. */
  syncTitleBarTheme: (theme: 'dark' | 'light'): void => {
    ipcRenderer.send('window:titleBarTheme', theme)
  },
  /** Recalcule les liens entre notes après un déplacement ; renvoie le nombre
   *  de fichiers modifiés. */
  updateLinksAfterMove: (root: string, oldPath: string, newPath: string): Promise<number> =>
    ipcRenderer.invoke('links:updateAfterMove', root, oldPath, newPath),
  /** Notes qui pointent vers celle-ci (chemins absolus). */
  backlinks: (root: string, target: string): Promise<string[]> =>
    ipcRenderer.invoke('links:backlinks', root, target),
  /** URL locale d'aperçu d'un document (null si le serveur n'a pas démarré). */
  docUrl: (path: string): Promise<string | null> => ipcRenderer.invoke('doc:url', path),
  pdf: {
    export: (html: string, defaultName: string): Promise<boolean> =>
      ipcRenderer.invoke('pdf:export', html, defaultName)
  },
  // Plusieurs terminaux par fenêtre : chaque message porte l'id de l'onglet.
  pty: {
    spawn: (termId: string, opts: { cwd?: string; cols: number; rows: number }): Promise<void> =>
      ipcRenderer.invoke('pty:spawn', termId, opts),
    input: (termId: string, data: string): void => {
      ipcRenderer.send('pty:input', termId, data)
    },
    resize: (termId: string, cols: number, rows: number): void => {
      ipcRenderer.send('pty:resize', termId, cols, rows)
    },
    kill: (termId: string): Promise<void> => ipcRenderer.invoke('pty:kill', termId),
    onData: (cb: (termId: string, data: string) => void): (() => void) => {
      const listener = (_e: IpcRendererEvent, termId: string, data: string): void => cb(termId, data)
      ipcRenderer.on('pty:data', listener)
      return () => ipcRenderer.off('pty:data', listener)
    },
    onExit: (cb: (termId: string, code: number) => void): (() => void) => {
      const listener = (_e: IpcRendererEvent, termId: string, code: number): void => cb(termId, code)
      ipcRenderer.on('pty:exit', listener)
      return () => ipcRenderer.off('pty:exit', listener)
    }
  },
  fs: {
    readFile: (path: string): Promise<string> => ipcRenderer.invoke('fs:readFile', path),
    readBinary: (path: string): Promise<Uint8Array> => ipcRenderer.invoke('fs:readBinary', path),
    saveAs: (defaultName: string, content: string): Promise<string | null> =>
      ipcRenderer.invoke('fs:saveAs', defaultName, content),
    writeFile: (path: string, content: string): Promise<void> =>
      ipcRenderer.invoke('fs:writeFile', path, content),
    openFolder: (): Promise<WorkspaceInfo | null> => ipcRenderer.invoke('fs:openFolder'),
    openPath: (path: string): Promise<WorkspaceInfo | null> =>
      ipcRenderer.invoke('fs:openPath', path),
    create: (parentDir: string, name: string, type: 'file' | 'dir'): Promise<string> =>
      ipcRenderer.invoke('fs:create', parentDir, name, type),
    rename: (path: string, newName: string): Promise<string> =>
      ipcRenderer.invoke('fs:rename', path, newName),
    move: (src: string, destDir: string): Promise<string> => ipcRenderer.invoke('fs:move', src, destDir),
    remove: (path: string): Promise<void> => ipcRenderer.invoke('fs:delete', path),
    reveal: (path: string): Promise<void> => ipcRenderer.invoke('fs:reveal', path),
    onTreeChanged: (cb: (tree: TreeNode[]) => void): (() => void) =>
      on<TreeNode[]>('fs:treeChanged', cb),
    onFileChanged: (cb: (path: string) => void): (() => void) =>
      on<string>('fs:fileChanged', cb)
  }
}

contextBridge.exposeInMainWorld('stancode', api)

export type StanCodeApi = typeof api
