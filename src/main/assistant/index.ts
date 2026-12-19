import { ipcMain, webContents as allWebContents } from 'electron'
import type {
  AssistantEvent,
  LoginState,
  ProviderInfo,
  ProviderStatus,
  SkillList,
  SessionRestore,
  Tier
} from '../../shared/types'
import type { AssistantSession, Provider } from './types'
import { claudeProvider } from './claude'
import { codexProvider } from './codex'
import { mistralProvider } from './mistral'
import { ollamaProvider } from './ollama'
import { cancelLogin, disposeLoginsForWebContents, startLogin, submitLoginCode } from './login'
import { listSkills } from './skills'

/* Registre des fournisseurs d'assistant. L'interface ne parle qu'à ces canaux
   « assistant:* », en désignant le fournisseur par son id : en ajouter un se
   limite à l'inscrire dans PROVIDERS. */
const PROVIDERS: Provider[] = [claudeProvider, mistralProvider, codexProvider, ollamaProvider]

const byId = (id: string): Provider | undefined => PROVIDERS.find((p) => p.id === id)

/* Une session par fil de conversation. Le fil est désigné par un identifiant
   choisi par l'interface : plusieurs fils d'un même fournisseur peuvent ainsi
   coexister, et chaque événement revient au fil qui l'a demandé. */
interface ThreadSession {
  providerId: string
  session: AssistantSession
}

/** Sessions par fenêtre, puis par fil. */
const sessions = new Map<number, Map<string, ThreadSession>>()

function sessionFor(
  windowId: number,
  threadId: string,
  provider: Provider,
  restore?: SessionRestore
): AssistantSession {
  let perWindow = sessions.get(windowId)
  if (!perWindow) {
    perWindow = new Map()
    sessions.set(windowId, perWindow)
  }
  const existing = perWindow.get(threadId)
  // Un fil reste attaché à son fournisseur ; s'il en change, on repart d'une
  // session neuve plutôt que de mêler deux conversations.
  if (existing && existing.providerId === provider.id) return existing.session
  existing?.session.reset()
  // Session neuve pour un fil qui a déjà vécu : on le reprend là où il en était.
  const session = provider.createSession(restore)
  perWindow.set(threadId, { providerId: provider.id, session })
  return session
}

function emitTo(windowId: number, threadId: string, event: AssistantEvent): void {
  const wc = allWebContents.fromId(windowId)
  if (wc && !wc.isDestroyed()) wc.send('assistant:event', { threadId, event })
}

export function registerAssistantHandlers(): void {
  // Tous les fournisseurs connus, avec leur état sur cette machine.
  ipcMain.handle('assistant:providers', async (): Promise<ProviderInfo[]> =>
    Promise.all(
      PROVIDERS.map(async (p) => {
        const raw = await p.status()
        const state = typeof raw === 'string' ? { status: raw } : raw
        return {
          id: p.id,
          name: p.name,
          kind: p.kind,
          status: state.status,
          tiers: state.tiers ?? p.tiers,
          ...(p.loginCommand ? { loginCommand: p.loginCommand } : {}),
          ...(p.login ? { canLogin: true } : {}),
          ...(state.setupHint ? { setupHint: state.setupHint } : {})
        }
      })
    )
  )

  ipcMain.handle('assistant:skills', (_e, id: string, cwd: string): Promise<SkillList> =>
    listSkills(id, cwd)
  )

  ipcMain.handle('assistant:status', async (_e, id: string): Promise<ProviderStatus> => {
    const provider = byId(id)
    if (!provider) return 'missing'
    const raw = await provider.status()
    return typeof raw === 'string' ? raw : raw.status
  })

  ipcMain.handle(
    'assistant:send',
    (
      event,
      threadId: string,
      providerId: string,
      prompt: string,
      cwd: string,
      tier: Tier,
      restore?: SessionRestore
    ) => {
      const windowId = event.sender.id
      const provider = byId(providerId)
      if (!provider) {
        emitTo(windowId, threadId, { type: 'error', message: 'not-found' })
        return
      }
      // Gamme non proposée par ce fournisseur : on retombe sur la standard.
      const effective = provider.tiers[tier] ? tier : 'standard'
      sessionFor(windowId, threadId, provider, restore).send(prompt, cwd, effective, (ev) =>
        emitTo(windowId, threadId, ev)
      )
    }
  )

  ipcMain.handle('assistant:cancel', (event, threadId: string) => {
    sessions.get(event.sender.id)?.get(threadId)?.session.cancel()
  })

  // Connexion sans terminal : avancement renvoyé sur « assistant:login ».
  ipcMain.handle('assistant:login', (event, providerId: string) => {
    const provider = byId(providerId)
    const report = (windowId: number, id: string, state: LoginState): void => {
      const wc = allWebContents.fromId(windowId)
      if (wc && !wc.isDestroyed()) wc.send('assistant:login', { providerId: id, state })
    }
    if (!provider) return report(event.sender.id, providerId, { phase: 'error', message: 'not-found' })
    return startLogin(provider, event.sender.id, report)
  })

  ipcMain.handle('assistant:loginCode', (_e, providerId: string, code: string) =>
    submitLoginCode(providerId, code)
  )

  ipcMain.handle('assistant:loginCancel', (_e, providerId: string) => cancelLogin(providerId))

  // Fil abandonné : on coupe sa réponse éventuelle et on oublie sa session.
  ipcMain.handle('assistant:dispose', (event, threadId: string) => {
    const perWindow = sessions.get(event.sender.id)
    perWindow?.get(threadId)?.session.reset()
    perWindow?.delete(threadId)
  })
}

/** Fenêtre fermée : on coupe ses réponses en cours et on oublie ses conversations. */
export function disposeAssistantForWebContents(windowId: number): void {
  disposeLoginsForWebContents(windowId)
  const perWindow = sessions.get(windowId)
  if (!perWindow) return
  for (const { session } of perWindow.values()) session.reset()
  sessions.delete(windowId)
}
