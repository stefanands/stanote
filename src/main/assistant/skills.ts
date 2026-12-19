import { readdir, readFile } from 'fs/promises'
import { homedir } from 'os'
import { basename, join } from 'path'
import type { SkillInfo, SkillList } from '../../shared/types'

/* Skills et commandes que l'on peut invoquer en tête de message.
 *
 * Claude : « /nom arguments ». Ses skills et commandes sont lus sur le disque
 * (dossier utilisateur et dossier du projet) ; la liste complète, plugins
 * compris, arrive avec le premier tour de chaque session (événement init) et
 * complète la lecture.
 * Codex : « $nom » cite un skill dans le message. */

const DESCRIPTION_MAX = 140

/** Commandes annoncées par Claude au démarrage de ses tours, par dossier. */
const announced = new Map<string, string[]>()

export function rememberCommands(cwd: string, names: unknown): void {
  if (!Array.isArray(names)) return
  announced.set(
    cwd,
    names.filter((n): n is string => typeof n === 'string' && n.length > 0)
  )
}

/** Valeur d'une clé du frontmatter YAML, sur une ligne ou repliée (> ou |). */
function frontmatterValue(text: string, key: string): string | undefined {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!fm) return undefined
  const lines = fm[1].split(/\r?\n/)
  const i = lines.findIndex((l) => l.startsWith(`${key}:`))
  if (i < 0) return undefined
  let value = lines[i].slice(key.length + 1).trim()
  if (value === '' || value === '>' || value === '|' || value === '>-' || value === '|-') {
    const folded: string[] = []
    for (const line of lines.slice(i + 1)) {
      if (!/^\s+/.test(line)) break
      folded.push(line.trim())
    }
    value = folded.join(' ')
  }
  return value.replace(/^["']|["']$/g, '').trim() || undefined
}

function shorten(text: string | undefined): string | undefined {
  if (!text) return undefined
  return text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 1)}…` : text
}

/** Dossiers de skills : chacun contient un SKILL.md. */
async function readSkillDirs(dir: string): Promise<SkillInfo[]> {
  let entries: string[]
  try {
    entries = await readdir(dir)
  } catch {
    return []
  }
  const out: SkillInfo[] = []
  for (const entry of entries) {
    if (entry.startsWith('.')) continue
    try {
      const text = await readFile(join(dir, entry, 'SKILL.md'), 'utf8')
      out.push({
        name: frontmatterValue(text, 'name') ?? entry,
        description: shorten(frontmatterValue(text, 'description'))
      })
    } catch {
      // pas de SKILL.md : ce n'est pas un skill
    }
  }
  return out
}

/** Commandes Claude : un fichier .md par commande, sous-dossiers en « dossier:nom ». */
async function readCommands(dir: string, prefix = ''): Promise<SkillInfo[]> {
  let entries: import('fs').Dirent[]
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const out: SkillInfo[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...(await readCommands(path, `${prefix}${entry.name}:`)))
    } else if (entry.name.endsWith('.md')) {
      let description: string | undefined
      try {
        const text = await readFile(path, 'utf8')
        description =
          frontmatterValue(text, 'description') ??
          text
            .replace(/^---[\s\S]*?---/, '')
            .split(/\r?\n/)
            .find((l) => l.trim())
            ?.trim()
      } catch {
        // illisible : la commande reste proposée, sans description
      }
      out.push({ name: `${prefix}${basename(entry.name, '.md')}`, description: shorten(description) })
    }
  }
  return out
}

/** Sans doublons, le premier venu gardant sa description ; tri alphabétique. */
function merge(lists: SkillInfo[][]): SkillInfo[] {
  const seen = new Map<string, SkillInfo>()
  for (const item of lists.flat()) {
    const known = seen.get(item.name)
    if (!known) seen.set(item.name, item)
    else if (!known.description && item.description) seen.set(item.name, item)
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export async function listSkills(providerId: string, cwd: string): Promise<SkillList> {
  const home = homedir()
  if (providerId === 'claude') {
    const found = await Promise.all([
      readSkillDirs(join(cwd, '.claude', 'skills')),
      readCommands(join(cwd, '.claude', 'commands')),
      readSkillDirs(join(home, '.claude', 'skills')),
      readCommands(join(home, '.claude', 'commands'))
    ])
    const fromInit = (announced.get(cwd) ?? []).map((name) => ({ name }))
    return { prefix: '/', items: merge([...found, fromInit]) }
  }
  if (providerId === 'codex') {
    const found = await Promise.all([
      readSkillDirs(join(cwd, '.codex', 'skills')),
      readSkillDirs(join(cwd, '.agents', 'skills')),
      readSkillDirs(join(process.env.CODEX_HOME || join(home, '.codex'), 'skills')),
      readSkillDirs(join(home, '.agents', 'skills'))
    ])
    return { prefix: '$', items: merge(found) }
  }
  return { prefix: '/', items: [] }
}
