import { useEffect, useRef } from 'react'
import { useWorkspace } from '../../stores/workspace'
import { useTheme } from '../../stores/theme'
import { useUi } from '../../stores/ui'
import { useTerminals } from '../../stores/terminals'
import { isInstalled, useActiveProvider, useActiveThread, useAssistant } from '../../stores/assistant'
import { useT } from '../../i18n'
import { lookOf } from '../../lib/providers'
import Icon from '../Icon'
import AssistantPane from './AssistantPane'
import {
  getTerminalHost,
  detachTerminalHost,
  refreshTerminal,
  spawnTerminalIfNeeded,
  restartTerminal,
  disposeTerminal,
  setTerminalTheme
} from './terminalHost'

/* L'hôte xterm survit au démontage (instances hors React) : changer d'onglet,
   passer en mode assistant ou changer de disposition ne perd ni le shell ni son
   historique. */
function TerminalHostSlot({ id }: { id: string }): JSX.Element {
  const t = useT()
  const rootPath = useWorkspace((s) => s.rootPath)
  const slotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = getTerminalHost(id, useTheme.getState().theme, t('terminalExited'))
    slotRef.current!.appendChild(host)
    requestAnimationFrame(() => refreshTerminal(id))

    // Démarre le shell : dès qu'un dossier est connu, sinon après un court délai
    // (le temps que la restauration fixe le dossier courant). Idempotent.
    let timer: ReturnType<typeof setTimeout> | undefined
    if (rootPath) spawnTerminalIfNeeded(id)
    else timer = setTimeout(() => spawnTerminalIfNeeded(id), 800)

    return () => {
      if (timer) clearTimeout(timer)
      detachTerminalHost(id) // ne détruit pas le terminal : il survit au démontage
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return <div className="terminal-slot" ref={slotRef} />
}

export default function TerminalPane(): JSX.Element {
  const t = useT()
  const theme = useTheme((s) => s.theme)
  const mode = useUi((s) => s.panelMode)
  const setMode = useUi((s) => s.setPanelMode)
  const assistantBusy = useActiveThread().busy
  const provider = useActiveProvider()
  // Un fournisseur désinstallé ne prête plus son nom ni sa couleur au panneau.
  const active = provider && isInstalled(provider) ? provider : null
  const look = lookOf(active?.id)
  /** plusieurs fournisseurs installés : le titre permet d'en changer */
  const canSwitch = useAssistant((s) => (s.providers ?? []).filter(isInstalled).length > 1)
  /** terminal affiché : les terminaux s'ouvrent et se choisissent comme des fils */
  const terminal = useTerminals((s) => s.list.find((e) => e.id === s.activeId) ?? null)

  useEffect(() => setTerminalTheme(theme), [theme])

  // En mode terminal, le panneau assistant n'est pas monté : on détecte quand
  // même le fournisseur, pour que le bouton porte d'emblée la bonne icône.
  useEffect(() => {
    if (mode === 'terminal' && useAssistant.getState().providers === null) {
      void useAssistant.getState().refresh()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Mode terminal retenu d'un lancement précédent, mais aucun terminal ouvert
  // dans cette session : on en ouvre un.
  useEffect(() => {
    if (mode === 'terminal' && !terminal) useTerminals.getState().show()
  }, [mode, terminal])

  const closeTerminal = (id: string): void => {
    useTerminals.getState().remove(id)
    disposeTerminal(id)
  }

  const isTerminal = mode === 'terminal' && terminal !== null

  return (
    <div
      className={isTerminal ? 'pane terminal-pane' : 'pane terminal-pane assistant-mode'}
      style={{ '--provider': look.color } as React.CSSProperties}
    >
      <div className="pane-header filetree-header">
        <span className={isTerminal ? '' : 'assistant-title'}>
          {isTerminal ? (
            `${t('terminal')} ${terminal.n}`
          ) : canSwitch ? (
            <button
              className="assistant-title-btn"
              title={t('assistantSwitch')}
              onClick={() => useAssistant.getState().setPicking(true)}
            >
              {active?.name ?? t('assistant')}
              <Icon name="chevron-down" size={10} />
            </button>
          ) : (
            (active?.name ?? t('assistant'))
          )}
        </span>

        <span className="pane-header-actions">
          {isTerminal ? (
            <>
              <button
                className="icon-btn"
                title={t('restartTerminal')}
                onClick={() => restartTerminal(terminal.id)}
              >
                <Icon name="refresh" size={17} />
              </button>
              <button
                className="icon-btn"
                title={t('terminalClose')}
                onClick={() => closeTerminal(terminal.id)}
              >
                <Icon name="close" size={15} />
              </button>
              <button
                className={
                  assistantBusy ? 'icon-btn assistant-btn assistant-pulse' : 'icon-btn assistant-btn'
                }
                title={t('askAssistant')}
                onClick={() => setMode('assistant')}
              >
                <Icon name={look.icon} size={17} />
              </button>
            </>
          ) : (
            <>
              {active && (
                <button
                  className="icon-btn"
                  title={t('threadNew')}
                  onClick={() => useAssistant.getState().newThread()}
                >
                  <Icon name="new-tab" size={17} />
                </button>
              )}
              <button
                className="icon-btn"
                title={t('backToTerminal')}
                onClick={() => useTerminals.getState().show()}
              >
                <Icon name="terminal" size={17} />
              </button>
            </>
          )}
        </span>
      </div>
      {isTerminal ? <TerminalHostSlot id={terminal.id} /> : <AssistantPane />}
    </div>
  )
}
