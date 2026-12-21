import { useEffect, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import {
  isInstalled,
  useActiveThread,
  useAssistant,
  useThreadList,
  type Thread
} from '../../stores/assistant'
import { useTerminals, type TerminalEntry } from '../../stores/terminals'
import { disposeTerminal } from './terminalHost'
import { useUi } from '../../stores/ui'
import { useWorkspace } from '../../stores/workspace'
import { useI18n, useT } from '../../i18n'
import { lookOf } from '../../lib/providers'
import Icon from '../Icon'

/** Heure si c'est aujourd'hui, sinon la date courte. */
function when(ts: number, locale: 'fr' | 'en'): string {
  const date = new Date(ts)
  const tag = locale === 'fr' ? 'fr-FR' : 'en-US'
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(tag, { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString(tag, { day: 'numeric', month: 'short' })
}

function ThreadItem({
  thread,
  active
}: {
  thread: Thread
  active: boolean
}): JSX.Element {
  const t = useT()
  const locale = useI18n((s) => s.locale)
  const providerName = useAssistant((s) => s.providers?.find((p) => p.id === thread.providerId)?.name)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(thread.title)
  const inputRef = useRef<HTMLInputElement>(null)
  const look = lookOf(thread.providerId)
  const title = thread.title || t('threadUntitled')

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  const startRename = (): void => {
    setDraft(thread.title)
    setEditing(true)
  }

  const commit = (): void => {
    setEditing(false)
    if (draft.trim() && draft.trim() !== thread.title) {
      useAssistant.getState().renameThread(thread.id, draft)
    }
  }

  const remove = (): void => {
    if (window.confirm(t('threadDeleteConfirm', { title }))) {
      useAssistant.getState().deleteThread(thread.id)
    }
  }

  return (
    <li
      className={active ? 'thread-item active' : 'thread-item'}
      title={providerName ? `${title} · ${providerName}` : title}
      onClick={() => {
        if (editing) return
        void useAssistant.getState().selectThread(thread.id)
        useUi.getState().revealAssistant()
      }}
      onDoubleClick={startRename}
      onKeyDown={(e) => {
        if (e.key === 'F2') startRename()
      }}
      tabIndex={0}
    >
      <span className="thread-icon" style={{ color: look.color }}>
        <Icon name={look.icon} size={12} />
      </span>
      {editing ? (
        <input
          ref={inputRef}
          className="thread-rename"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation()
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setEditing(false)
          }}
        />
      ) : (
        <span className="thread-title">{title}</span>
      )}
      {thread.busy ? (
        <span className="thread-busy" title={t('threadBusy', { name: providerName ?? '' })} />
      ) : (
        !editing && <span className="thread-time">{when(thread.updatedAt, locale)}</span>
      )}
      {!editing && (
        <span className="thread-actions">
          <button
            className="icon-btn"
            title={t('threadRename')}
            onClick={(e) => {
              e.stopPropagation()
              startRename()
            }}
          >
            <Icon name="rename" size={12} />
          </button>
          <button
            className="icon-btn"
            title={t('threadDelete')}
            onClick={(e) => {
              e.stopPropagation()
              remove()
            }}
          >
            <Icon name="trash" size={12} />
          </button>
        </span>
      )}
    </li>
  )
}

/** Terminal de la session, rangé avec les fils : un clic l'affiche. */
function TerminalItem({ entry, active }: { entry: TerminalEntry; active: boolean }): JSX.Element {
  const t = useT()
  const locale = useI18n((s) => s.locale)
  const title = `${t('terminal')} ${entry.n}`
  return (
    <li
      className={active ? 'thread-item active' : 'thread-item'}
      title={title}
      onClick={() => useTerminals.getState().select(entry.id)}
      tabIndex={0}
    >
      <span className="thread-icon">
        <Icon name="terminal" size={12} />
      </span>
      <span className="thread-title">{title}</span>
      <span className="thread-time">{when(entry.createdAt, locale)}</span>
      <span className="thread-actions">
        <button
          className="icon-btn"
          title={t('terminalClose')}
          onClick={(e) => {
            e.stopPropagation()
            useTerminals.getState().remove(entry.id)
            disposeTerminal(entry.id)
          }}
        >
          <Icon name="close" size={12} />
        </button>
      </span>
    </li>
  )
}

/** Menu « + » : un fil neuf avec l'assistant choisi, ou un terminal. */
function NewMenu({ onClose }: { onClose: () => void }): JSX.Element {
  const t = useT()
  const providers = useAssistant(useShallow((s) => (s.providers ?? []).filter(isInstalled)))
  return (
    <>
      <div className="popover-backdrop" onClick={onClose} />
      <div className="thread-new-menu">
        {providers.map((p) => {
          const look = lookOf(p.id)
          return (
            <button
              key={p.id}
              className="thread-new-option"
              onClick={() => {
                useAssistant.getState().startThread(p.id)
                useUi.getState().revealAssistant()
                onClose()
              }}
            >
              <span className="thread-icon" style={{ color: look.color }}>
                <Icon name={look.icon} size={13} />
              </span>
              <span>{p.name}</span>
              {p.status !== 'ready' && <span className="thread-new-hint">{t('threadNewNeedsSetup')}</span>}
            </button>
          )
        })}
        {providers.length > 0 && <div className="context-menu-sep" />}
        <button
          className="thread-new-option"
          onClick={() => {
            useTerminals.getState().add()
            onClose()
          }}
        >
          <span className="thread-icon">
            <Icon name="terminal" size={13} />
          </span>
          <span>{t('terminal')}</span>
        </button>
      </div>
    </>
  )
}

/** Fils du dossier ouvert, en haut de la barre latérale, suivis des terminaux
 *  de la session : un clic en ouvre un dans la discussion, double-clic ou F2
 *  renomme un fil. */
export default function ThreadList(): JSX.Element {
  const t = useT()
  const threads = useThreadList()
  const activeId = useActiveThread().id
  const panelMode = useUi((s) => s.panelMode)
  const terminals = useTerminals((s) => s.list)
  const activeTerminal = useTerminals((s) => s.activeId)
  const rootPath = useWorkspace((s) => s.rootPath)
  const [menu, setMenu] = useState(false)
  const onTerminal = panelMode === 'terminal' && activeTerminal !== null

  return (
    <div className="pane thread-pane">
      <div className="pane-header filetree-header">
        <span>{t('threadsTitle')}</span>
        {rootPath && (
          <span className="thread-new">
            <button
              className={menu ? 'icon-btn active' : 'icon-btn'}
              title={t('threadNewMenu')}
              onClick={() => setMenu((v) => !v)}
            >
              <Icon name="new-tab" size={15} />
            </button>
            {menu && <NewMenu onClose={() => setMenu(false)} />}
          </span>
        )}
      </div>
      {threads.length === 0 && terminals.length === 0 ? (
        <p className="thread-empty hint">{t('threadsEmpty')}</p>
      ) : (
        <ul className="thread-items">
          {threads.map((thread) => (
            <ThreadItem
              key={thread.id}
              thread={thread}
              active={!onTerminal && thread.id === activeId}
            />
          ))}
          {terminals.map((entry) => (
            <TerminalItem key={entry.id} entry={entry} active={onTerminal && entry.id === activeTerminal} />
          ))}
        </ul>
      )}
    </div>
  )
}
