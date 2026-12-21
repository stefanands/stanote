import type { ChildProcess } from 'child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { createInterface } from 'readline'
import { shell } from 'electron'
import type { LoginState } from '../../shared/types'
import { cliEnv, launch, resolveBin, stop } from './cli'
import type { LoginSpec, Provider } from './types'

/* Connexion à un fournisseur sans passer par le terminal : Stanote lance la
   commande de connexion du CLI lui-même (`claude auth login`, `codex login`),
   ouvre la page de connexion dans le navigateur et, si la page affiche un
   code, le transmet au CLI. Stanote ne lit ni ne garde aucun identifiant :
   c'est le CLI qui les enregistre, et son état fait foi à la fin.
   Approche inspirée de t3code (github.com/pingdotgg/t3code, licence MIT). */

/** Au-delà, la connexion est abandonnée : l'utilisateur est parti. */
const LOGIN_TIMEOUT_MS = 10 * 60_000
/** Délai laissé au CLI pour ouvrir lui-même le navigateur avant qu'on ouvre
 *  la page qu'il a écrite. */
const OPEN_FALLBACK_MS = 1_500

// Séquences d'échappement du terminal (couleurs, liens), à retirer avant de
// chercher une adresse dans la sortie du CLI.
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b(?:\][^\u0007\u001b]*(?:\u0007|\u001b\\)|\[[0-9;?]*[ -/]*[@-~])/g
const HTTPS = /https:\/\/\S+/g
const TRAILING = /[.,;:!?)>\]"']+$/

/** Adresse de connexion valable pour ce fournisseur, sinon undefined. */
function signInUrl(text: string, hosts: RegExp): string | undefined {
  const value = text.trim()
  if (value.length > 16_384 || /\s/.test(value)) return undefined
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && hosts.test(url.hostname)
      ? value
      : undefined
  } catch {
    return undefined
  }
}

function findSignInUrl(line: string, hosts: RegExp): string | undefined {
  for (const match of line.replace(ANSI, '').matchAll(HTTPS)) {
    const url = signInUrl(match[0].replace(TRAILING, ''), hosts)
    if (url) return url
  }
  return undefined
}

/** La page revient d'elle-même vers le CLI (adresse locale) : pas de code à coller. */
function redirectsLocally(url: string): boolean {
  try {
    const redirect = new URL(url).searchParams.get('redirect_uri')
    if (!redirect) return false
    const host = new URL(redirect).hostname.toLowerCase()
    return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(host)
  } catch {
    return false
  }
}

interface Flow {
  proc: ChildProcess
  /** fenêtre qui a lancé la connexion et suit son avancement */
  owner: number
  dir: string | null
  timers: ReturnType<typeof setTimeout | typeof setInterval>[]
  codeSent: boolean
  finished: boolean
  /** arrêtée par Stanote (délai dépassé) : taskkill rend 1, pas null */
  stopped: boolean
}

/** Une connexion au plus par fournisseur : les identifiants sont communs à
 *  toutes les fenêtres. */
const flows = new Map<string, Flow>()

type Report = (windowId: number, providerId: string, state: LoginState) => void

function cleanup(flow: Flow): void {
  for (const t of flow.timers) clearTimeout(t as ReturnType<typeof setTimeout>)
  flow.timers = []
  if (flow.dir) {
    try {
      rmSync(flow.dir, { recursive: true, force: true })
    } catch {
      // dossier temporaire : le système finira par le vider
    }
    flow.dir = null
  }
}

/* Le CLI de Claude ouvre la page via la variable BROWSER. On la remplace par un
   petit script qui note l'adresse dans un fichier : Stanote l'ouvre ensuite
   lui-même, et sait si la page reviendra seule ou affichera un code. Sous
   Windows, pas de script portable : le CLI ouvre la page et écrit l'adresse. */
function browserCapture(): { dir: string; env: Record<string, string>; read: () => string | null } | null {
  if (process.platform === 'win32') return null
  try {
    const dir = mkdtempSync(join(tmpdir(), 'stanote-login-'))
    const target = join(dir, 'url')
    const partial = join(dir, 'url.partial')
    const helper = join(dir, 'browser')
    const q = (s: string): string => `'${s.replaceAll("'", `'"'"'`)}'`
    writeFileSync(helper, `#!/bin/sh\nprintf '%s\\n' "$@" > ${q(partial)} && mv ${q(partial)} ${q(target)}\n`)
    chmodSync(helper, 0o700)
    return {
      dir,
      env: { BROWSER: helper },
      read: () => {
        try {
          return readFileSync(target, 'utf8')
        } catch {
          return null
        }
      }
    }
  } catch {
    return null
  }
}

export async function startLogin(
  provider: Provider,
  windowId: number,
  report: Report
): Promise<void> {
  const spec: LoginSpec | undefined = provider.login
  if (!spec) return report(windowId, provider.id, { phase: 'error', message: 'unsupported' })

  // Une connexion déjà en cours : la nouvelle demande la remplace.
  cancelLogin(provider.id)

  const bin = await resolveBin(spec.bin)
  if (!bin) return report(windowId, provider.id, { phase: 'error', message: 'not-found' })

  const capture = spec.captureBrowser ? browserCapture() : null
  let proc: ChildProcess
  try {
    // launch passe par cross-spawn : sous Windows, les CLI installés par npm
    // sont des scripts .cmd, lancés sans console et arguments protégés.
    proc = launch(bin, spec.args, capture?.dir ?? tmpdir(), cliEnv(bin, capture?.env ?? {}))
  } catch {
    if (capture) rmSync(capture.dir, { recursive: true, force: true })
    return report(windowId, provider.id, { phase: 'error', message: 'start-failed' })
  }

  const flow: Flow = { proc, owner: windowId, dir: capture?.dir ?? null, timers: [], codeSent: false, finished: false, stopped: false }
  flows.set(provider.id, flow)
  report(windowId, provider.id, { phase: 'starting' })

  let shownUrl: string | null = null
  /** Montre la page à l'utilisateur (et l'ouvre si `open`), une seule fois. */
  const show = (url: string, open: boolean): void => {
    if (shownUrl || flow.finished) return
    shownUrl = url
    if (open) void shell.openExternal(url)
    const needsCode = spec.acceptsCode && !redirectsLocally(url)
    report(flow.owner, provider.id, { phase: 'waiting', url, needsCode })
  }

  // Adresse confiée au script BROWSER : c'est celle que le CLI voulait ouvrir.
  if (capture) {
    flow.timers.push(
      setInterval(() => {
        const text = capture.read()
        const url = text
          ?.split(/\r?\n/)
          .map((line) => signInUrl(line, spec.hosts))
          .find((u) => u !== undefined)
        if (url) show(url, true)
      }, 200)
    )
  }

  // Adresse écrite par le CLI. Sans script BROWSER, le CLI ouvre la page
  // lui-même : on se contente de la proposer. Avec, on lui laisse un instant
  // pour passer par le script avant d'ouvrir celle-ci.
  const tail: string[] = []
  const onLine = (line: string): void => {
    tail.push(line)
    if (tail.length > 20) tail.shift()
    const url = findSignInUrl(line, spec.hosts)
    if (!url || shownUrl) return
    if (!capture) return show(url, false)
    flow.timers.push(setTimeout(() => show(url, true), OPEN_FALLBACK_MS))
  }
  if (proc.stdout) createInterface({ input: proc.stdout }).on('line', onLine)
  if (proc.stderr) createInterface({ input: proc.stderr }).on('line', onLine)

  flow.timers.push(
    setTimeout(() => {
      if (flow.finished) return
      flow.stopped = true
      stop(proc)
    }, LOGIN_TIMEOUT_MS)
  )

  proc.on('error', () => {
    if (flow.finished) return
    flow.finished = true
    cleanup(flow)
    if (flows.get(provider.id) === flow) flows.delete(provider.id)
    report(flow.owner, provider.id, { phase: 'error', message: 'start-failed' })
  })

  proc.on('close', async (code) => {
    if (flow.finished) return
    flow.finished = true
    cleanup(flow)
    if (flows.get(provider.id) === flow) flows.delete(provider.id)
    if (code === null || flow.stopped) return report(flow.owner, provider.id, { phase: 'cancelled' })
    // Le CLI fait foi : connecté ou pas, quel que soit son code de sortie.
    const raw = await provider.status()
    const status = typeof raw === 'string' ? raw : raw.status
    if (status === 'ready') return report(flow.owner, provider.id, { phase: 'done' })
    const last = tail.map((l) => l.replace(ANSI, '').trim()).filter(Boolean).pop()
    report(flow.owner, provider.id, { phase: 'error', message: last || `exit ${code}` })
  })
}

/** Transmet au CLI le code affiché par la page de connexion. */
export function submitLoginCode(providerId: string, code: string): boolean {
  const flow = flows.get(providerId)
  const value = code.trim()
  if (!flow || flow.codeSent || !value || value.length > 4096 || /\s/.test(value)) return false
  if (!flow.proc.stdin || flow.proc.stdin.destroyed) return false
  flow.codeSent = true
  flow.proc.stdin.write(`${value}\n`)
  return true
}

export function cancelLogin(providerId: string): void {
  const flow = flows.get(providerId)
  if (!flow) return
  flows.delete(providerId)
  // Arrêt voulu : l'interface le sait déjà, la fin du processus ne dit rien.
  flow.finished = true
  cleanup(flow)
  // Sous Windows, stop emporte cmd.exe et le CLI qu'il a lancé (taskkill /T).
  stop(flow.proc)
}

/** Fenêtre fermée : ses connexions en cours s'arrêtent avec elle. */
export function disposeLoginsForWebContents(windowId: number): void {
  for (const [id, flow] of flows) if (flow.owner === windowId) cancelLogin(id)
}
