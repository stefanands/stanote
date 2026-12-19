import { app, ipcMain } from 'electron'
import { promises as fsp } from 'fs'
import { join } from 'path'
import type { StoredThread, ThreadMeta } from '../shared/types'

/* Fils de conversation conservés entre deux lancements. Un fichier JSON par
   fil (ses messages), plus un index des métadonnées pour lister vite les fils
   d'un dossier sans tout relire. Tout vit dans le dossier de données de
   l'application, jamais dans les dossiers de l'utilisateur. */

const dir = (): string => join(app.getPath('userData'), 'threads')
const indexPath = (): string => join(dir(), 'index.json')

/** Identifiant de fil sûr comme nom de fichier (pas de chemin glissé dedans). */
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/
const threadPath = (id: string): string => join(dir(), `${id}.json`)

/** Index en mémoire, chargé au premier besoin. */
let index: Map<string, ThreadMeta> | null = null
/** Écritures sérialisées : deux sauvegardes rapprochées ne se croisent pas. */
let queue: Promise<unknown> = Promise.resolve()

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task)
  queue = next.catch(() => undefined)
  return next
}

/** Écriture atomique : un fichier à moitié écrit ne remplace jamais le bon. */
async function writeJson(path: string, data: unknown): Promise<void> {
  await fsp.mkdir(dir(), { recursive: true })
  const tmp = `${path}.${process.pid}.tmp`
  await fsp.writeFile(tmp, JSON.stringify(data), 'utf-8')
  await fsp.rename(tmp, path)
}

async function loadIndex(): Promise<Map<string, ThreadMeta>> {
  if (index) return index
  try {
    const list = JSON.parse(await fsp.readFile(indexPath(), 'utf-8')) as ThreadMeta[]
    index = new Map(list.filter((m) => m && SAFE_ID.test(m.id)).map((m) => [m.id, m]))
  } catch {
    index = new Map() // pas encore de fils, ou index illisible : on repart de zéro
  }
  return index
}

const saveIndex = (map: Map<string, ThreadMeta>): Promise<void> =>
  writeJson(indexPath(), [...map.values()])

/** Métadonnées seules : les messages restent dans le fichier du fil. */
function metaOf(thread: StoredThread): ThreadMeta {
  const { messages: _messages, ...meta } = thread
  return meta
}

export function registerThreadHandlers(): void {
  // Fils d'un dossier, du plus récent au plus ancien.
  ipcMain.handle('threads:list', async (_e, cwd: string): Promise<ThreadMeta[]> => {
    const map = await loadIndex()
    return [...map.values()].filter((m) => m.cwd === cwd).sort((a, b) => b.updatedAt - a.updatedAt)
  })

  ipcMain.handle('threads:load', async (_e, id: string): Promise<StoredThread | null> => {
    if (!SAFE_ID.test(id)) return null
    try {
      return JSON.parse(await fsp.readFile(threadPath(id), 'utf-8')) as StoredThread
    } catch {
      return null
    }
  })

  ipcMain.handle('threads:save', (_e, thread: StoredThread) =>
    serialize(async () => {
      if (!thread || !SAFE_ID.test(thread.id) || !Array.isArray(thread.messages)) return
      const map = await loadIndex()
      await writeJson(threadPath(thread.id), thread)
      map.set(thread.id, metaOf(thread))
      await saveIndex(map)
    })
  )

  ipcMain.handle('threads:delete', (_e, id: string) =>
    serialize(async () => {
      if (!SAFE_ID.test(id)) return
      const map = await loadIndex()
      map.delete(id)
      await saveIndex(map)
      await fsp.rm(threadPath(id), { force: true })
    })
  )
}
