import { useEffect, useRef, useState } from 'react'
import type { SkillList } from '../../../shared/types'
import { useAssistant, useThreadList } from '../../stores/assistant'
import { useI18n, useT } from '../../i18n'
import { lookOf } from '../../lib/providers'
import Icon, { type IconName } from '../Icon'

/* Suggestions de la zone de saisie :
 *   « @ » cite un autre fil du dossier (son contenu part avec le message) ;
 *   « / » en tête de message propose les skills et commandes de l'assistant. */

interface Trigger {
  kind: 'mention' | 'skill'
  /** début du mot déclencheur (le « @ » ou le « / ») */
  start: number
  /** position du curseur */
  end: number
  query: string
}

interface Item {
  key: string
  label: string
  hint?: string
  icon: IconName
  color?: string
  /** texte qui remplace le mot déclencheur */
  insert: string
  mention?: { id: string; title: string }
}

const MAX_MENTIONS = 8

function detect(value: string, caret: number, skills: boolean): Trigger | null {
  const before = value.slice(0, caret)
  if (skills) {
    const slash = /^\/(\S*)$/.exec(before)
    if (slash) return { kind: 'skill', start: 0, end: caret, query: slash[1] }
  }
  // Les titres de fils ont des espaces : la recherche en accepte quelques-uns.
  const at = /(^|\s)@([^@\n]{0,40})$/.exec(before)
  if (at) return { kind: 'mention', start: caret - at[2].length - 1, end: caret, query: at[2] }
  return null
}

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

export function useComposerSuggest(opts: {
  input: string
  setInput: (value: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement>
  providerId: string | null
  rootPath: string | null
  threadId: string
}): {
  popover: JSX.Element | null
  /** à appeler en premier dans onKeyDown ; true si la touche est prise */
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => boolean
  /** à appeler quand le texte ou le curseur bouge */
  onCaret: () => void
  /** ids des fils cités encore présents dans le texte, puis oubli */
  takeMentions: (text: string) => string[]
} {
  const { input, setInput, inputRef, providerId, rootPath, threadId } = opts
  const t = useT()
  const locale = useI18n((s) => s.locale)
  const threads = useThreadList()
  const providers = useAssistant((s) => s.providers)
  const [trigger, setTrigger] = useState<Trigger | null>(null)
  const [selected, setSelected] = useState(0)
  const [skills, setSkills] = useState<SkillList | null>(null)
  /** Échap ferme la liste jusqu'au prochain changement de texte */
  const dismissed = useRef<string | null>(null)
  const mentions = useRef<{ id: string; title: string }[]>([])
  const canSkill = providerId === 'claude' || providerId === 'codex'

  // Skills relus à chaque ouverture de la liste : un skill installé entre-temps
  // apparaît sans relancer Stanote.
  const wantSkills = trigger?.kind === 'skill'
  useEffect(() => {
    if (!wantSkills || !providerId || !rootPath) return
    let alive = true
    void window.stancode.assistant.skills(providerId, rootPath).then((list) => {
      if (alive) setSkills(list)
    })
    return () => {
      alive = false
    }
  }, [wantSkills, providerId, rootPath])

  const onCaret = (): void => {
    const el = inputRef.current
    if (!el) return
    if (dismissed.current !== null && dismissed.current !== el.value) dismissed.current = null
    const next = dismissed.current === null ? detect(el.value, el.selectionStart, canSkill) : null
    setTrigger((prev) => {
      if (prev?.kind !== next?.kind || prev?.query !== next?.query) setSelected(0)
      return next
    })
  }

  // Le texte change aussi sans frappe (envoi, changement de fil).
  useEffect(onCaret, [input]) // eslint-disable-line react-hooks/exhaustive-deps

  let items: Item[] = []
  if (trigger?.kind === 'mention') {
    const q = norm(trigger.query.trim())
    // « @titre complet » suivi d'une espace : la citation est faite, on se tait.
    const done = /\s$/.test(trigger.query) && threads.some((th) => norm(th.title) === q)
    items = threads
      .filter(() => !done)
      .filter((th) => th.id !== threadId && th.title && norm(th.title).includes(q))
      .slice(0, MAX_MENTIONS)
      .map((th) => {
        const look = lookOf(th.providerId)
        const name = providers?.find((p) => p.id === th.providerId)?.name ?? ''
        const date = new Date(th.updatedAt).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-US', {
          day: 'numeric',
          month: 'short'
        })
        return {
          key: th.id,
          label: th.title,
          hint: `${name} · ${date}`,
          icon: look.icon,
          color: look.color,
          insert: `@${th.title} `,
          mention: { id: th.id, title: th.title }
        }
      })
    // Une espace sans aucun titre correspondant : ce n'était pas une citation.
    if (items.length === 0 && /\s/.test(trigger.query)) items = []
  } else if (trigger?.kind === 'skill' && skills) {
    const q = norm(trigger.query)
    items = skills.items
      .filter((s) => norm(s.name).includes(q))
      .sort((a, b) => Number(norm(b.name).startsWith(q)) - Number(norm(a.name).startsWith(q)))
      .map((s) => ({
        key: s.name,
        label: `${skills.prefix}${s.name}`,
        hint: s.description,
        icon: 'sparkle' as IconName,
        insert: `${skills.prefix}${s.name} `
      }))
  }

  const open = trigger !== null && (items.length > 0 || trigger.kind === 'skill')

  const accept = (item: Item): void => {
    if (!trigger) return
    const value = input.slice(0, trigger.start) + item.insert + input.slice(trigger.end)
    const caret = trigger.start + item.insert.length
    if (item.mention && !mentions.current.some((m) => m.id === item.mention!.id)) {
      mentions.current.push(item.mention)
    }
    setInput(value)
    setTrigger(null)
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(caret, caret)
    })
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (!open) return false
    if (e.key === 'Escape') {
      e.preventDefault()
      dismissed.current = input
      setTrigger(null)
      return true
    }
    if (items.length === 0) return false
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setSelected((i) => (i + step + items.length) % items.length)
      return true
    }
    if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') {
      e.preventDefault()
      accept(items[Math.min(selected, items.length - 1)])
      return true
    }
    return false
  }

  /* Fils choisis dans la liste, et aussi « @titre » tapé en entier à la main.
     Les titres les plus longs d'abord : « @Plan du lancement » ne doit pas
     citer en plus un fil nommé « Plan ». */
  const takeMentions = (text: string): string[] => {
    const lower = norm(text)
    let rest = lower
    const ids = new Set<string>()
    const candidates = [
      ...mentions.current,
      ...threads.filter((th) => th.title).map((th) => ({ id: th.id, title: th.title }))
    ].sort((a, b) => b.title.length - a.title.length)
    for (const c of candidates) {
      const token = `@${norm(c.title)}`
      const at = rest.indexOf(token)
      if (c.id === threadId || at < 0) continue
      const after = rest[at + token.length]
      if (after !== undefined && /[\p{L}\p{N}]/u.test(after)) continue // « @Planning » ≠ « @Plan »
      ids.add(c.id)
      rest = rest.slice(0, at) + ' '.repeat(token.length) + rest.slice(at + token.length)
    }
    mentions.current = []
    return [...ids]
  }

  const popover = open ? (
    <div className="composer-suggest" onMouseDown={(e) => e.preventDefault()}>
      <div className="composer-suggest-title">
        {trigger!.kind === 'mention' ? t('suggestThreads') : t('suggestSkills')}
      </div>
      {items.length === 0 ? (
        <div className="composer-suggest-empty">
          {skills === null ? t('suggestLoading') : t('suggestNoSkill')}
        </div>
      ) : (
        <ul>
          {items.map((item, i) => (
            <li
              key={item.key}
              className={i === selected ? 'composer-suggest-item active' : 'composer-suggest-item'}
              onMouseEnter={() => setSelected(i)}
              onClick={() => accept(item)}
              ref={(el) => {
                if (el && i === selected) el.scrollIntoView({ block: 'nearest' })
              }}
            >
              <span className="composer-suggest-icon" style={item.color ? { color: item.color } : undefined}>
                <Icon name={item.icon} size={12} />
              </span>
              <span className="composer-suggest-label">{item.label}</span>
              {item.hint && <span className="composer-suggest-hint">{item.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  ) : null

  return { popover, onKeyDown, onCaret, takeMentions }
}
