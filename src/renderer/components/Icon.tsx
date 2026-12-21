export type IconName =
  | 'files'
  | 'threads'
  | 'terminal'
  | 'search'
  | 'refresh'
  | 'close'
  | 'more'
  | 'sun'
  | 'moon'
  | 'chevron'
  | 'chevron-down'
  | 'layout-left'
  | 'layout-right'
  | 'layout-sidebar'
  | 'file-plus'
  | 'folder-plus'
  | 'rename'
  | 'trash'
  | 'reveal'
  | 'copy'
  | 'check'
  | 'eye'
  | 'new-tab'
  | 'folder'
  | 'folder-open'
  | 'file'
  | 'file-text'
  | 'file-image'
  | 'file-code'
  | 'sparkle'
  | 'send'
  | 'stop'
  | 'cassette'
  | 'play'
  | 'pause'
  | 'next'
  | 'disc'
  | 'radio'
  | 'bolt'
  | 'robot'
  | 'brain'
  | 'wind'
  | 'hexagon'
  | 'home'

const paths: Record<IconName, JSX.Element> = {
  chevron: <polyline points="6 3.5 10.5 8 6 12.5" />,
  'chevron-down': <polyline points="3.5 6 8 10.5 12.5 6" />,
  'layout-left': (
    <>
      <rect x="1.5" y="3" width="2.6" height="10" rx="0.8" />
      <rect x="5.4" y="3" width="4" height="10" rx="0.8" />
      <rect x="10.7" y="3" width="3.8" height="10" rx="0.8" />
    </>
  ),
  'layout-right': (
    <>
      <rect x="11.9" y="3" width="2.6" height="10" rx="0.8" />
      <rect x="6.6" y="3" width="4" height="10" rx="0.8" />
      <rect x="1.5" y="3" width="3.8" height="10" rx="0.8" />
    </>
  ),
  'layout-sidebar': (
    <>
      <rect x="2" y="3" width="3.4" height="10" rx="1" />
      <rect x="7" y="3" width="7" height="5.4" rx="1" />
      <rect x="7" y="9.6" width="7" height="3.4" rx="1" />
    </>
  ),
  'file-plus': (
    <>
      <path d="M4 2.5h4.5L12 6v7.5H4z" />
      <line x1="8" y1="7.5" x2="8" y2="11" />
      <line x1="6.25" y1="9.25" x2="9.75" y2="9.25" />
    </>
  ),
  'folder-plus': (
    <>
      <path d="M2 4h4l1.3 1.6H14v7.4H2z" />
      <line x1="8" y1="8" x2="8" y2="11.4" />
      <line x1="6.3" y1="9.7" x2="9.7" y2="9.7" />
    </>
  ),
  rename: (
    <>
      <path d="M9.5 3.5 12.5 6.5 6 13H3v-3z" />
      <line x1="8.5" y1="4.5" x2="11.5" y2="7.5" />
    </>
  ),
  trash: (
    <>
      <polyline points="3 4.5 13 4.5" />
      <path d="M5.5 4.5V13h5V4.5" />
      <path d="M6.5 4.5V3h3v1.5" />
    </>
  ),
  reveal: (
    <>
      <path d="M12.5 9v3.5H3.5V4H7" />
      <polyline points="9.5 3 13 3 13 6.5" />
      <line x1="13" y1="3" x2="8" y2="8" />
    </>
  ),
  files: <path d="M2 4h4l1.3 1.6H14v7.4H2z" />,
  /* « Fils » : deux bulles de conversation décalées */
  threads: (
    <>
      <path d="M2.5 3h7.5v5.2H5.6L3.4 10V8.2h-.9z" />
      <path d="M12 6.2h1.5v5.3h-.9v1.8l-2.2-1.8H6.6v-1.4" />
    </>
  ),
  copy: (
    <>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 2.5h-8v8" />
    </>
  ),
  check: <polyline points="3 8.5 6.5 12 13 4.5" />,
  /* « Nouvel onglet » : cadre ouvert en haut à droite + plus. Icône pleine
     (d'après le tracé fourni, ramené du gabarit 32 au nôtre de 16). */
  'new-tab': (
    <g fill="currentColor" stroke="none" transform="scale(0.5)">
      <path d="m23.14,16.43c-.55,0-1,.45-1,1v6.57c0,.55-.45,1-1,1h-13.14c-.55,0-1-.45-1-1v-13.14c0-.55.45-1,1-1h6.57c.55,0,1-.45,1-1s-.45-1-1-1h-6.57c-1.65,0-3,1.35-3,3v13.14c0,1.65,1.35,3,3,3h13.14c1.65,0,3-1.35,3-3v-6.57c0-.55-.45-1-1-1Z" />
      <path d="m27.17,7.88h-3.03v-3.03c0-.55-.45-1-1-1s-1,.45-1,1v3.03h-3.03c-.55,0-1,.45-1,1s.45,1,1,1h3.03v3.03c0,.55.45,1,1,1s1-.45,1-1v-3.03h3.03c.55,0,1-.45,1-1s-.45-1-1-1Z" />
    </g>
  ),
  eye: (
    <>
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
    </>
  ),
  sparkle: (
    // Étoile Claude : 8 branches, trait épais (indépendant du trait global)
    <g strokeWidth={1.8}>
      <line x1="8" y1="1.8" x2="8" y2="14.2" />
      <line x1="1.8" y1="8" x2="14.2" y2="8" />
      <line x1="3.6" y1="3.6" x2="12.4" y2="12.4" />
      <line x1="12.4" y1="3.6" x2="3.6" y2="12.4" />
    </g>
  ),
  send: (
    <>
      <line x1="8" y1="13" x2="8" y2="3.5" />
      <polyline points="4 7.5 8 3.5 12 7.5" />
    </>
  ),
  stop: <rect x="4.5" y="4.5" width="7" height="7" rx="1" />,
  /* Gammes de modèle : tâche simple, tâche complexe, raisonnement */
  /* Gamme rapide : l'éclair. */
  bolt: <path d="M9 1.8 4 9h3.6L7 14.2 12 7H8.4z" />,
  robot: (
    <>
      <rect x="2.8" y="5.5" width="10.4" height="7.5" rx="2" />
      <path d="M8 5.5V3" />
      <circle cx="8" cy="2.3" r="0.7" />
      <circle cx="6" cy="9" r="0.6" fill="currentColor" />
      <circle cx="10" cy="9" r="0.6" fill="currentColor" />
      <path d="M6.6 11.2h2.8" />
    </>
  ),
  brain: (
    <>
      <path d="M8 3.6C6.6 2.4 4.2 3 4.1 5 2.6 5.5 2.2 7.5 3.2 8.5c-.9 1.6.2 3.6 2 3.5.6 1.1 2 1.5 2.8.6" />
      <path d="M8 3.6c1.4-1.2 3.8-.6 3.9 1.4 1.5.5 1.9 2.5.9 3.5.9 1.6-.2 3.6-2 3.5-.6 1.1-2 1.5-2.8.6" />
      <path d="M8 3.6v9" />
    </>
  ),
  /* Mistral : le vent du même nom, plutôt que le logo de la marque. */
  wind: (
    <>
      <path d="M2 6h8.2a2 2 0 1 0-2-2" />
      <path d="M2 9h10.5a2 2 0 1 1-2 2" />
      <path d="M2 12h4.5" />
    </>
  ),
  home: (
    <>
      <path d="M2.5 7.5 8 3l5.5 4.5" />
      <path d="M4 6.5v6.5h8V6.5" />
      <path d="M6.8 13v-3.2h2.4V13" />
    </>
  ),
  /* Codex : hexagone et invite de commande, sans reprendre de logo. */
  hexagon: (
    <>
      <path d="M8 1.8 13.4 4.9v6.2L8 14.2 2.6 11.1V4.9Z" />
      <polyline points="5.9 6.6 7.6 8 5.9 9.4" />
      <path d="M8.6 9.6h1.8" />
    </>
  ),
  cassette: (
    <>
      <rect x="2" y="4" width="12" height="8" rx="1.5" />
      <circle cx="6" cy="8" r="1.3" />
      <circle cx="10" cy="8" r="1.3" />
      <line x1="5" y1="11" x2="11" y2="11" />
    </>
  ),
  play: <path d="M5.5 4 12 8 5.5 12Z" />,
  pause: (
    <>
      <rect x="5" y="4" width="2" height="8" rx="0.6" />
      <rect x="9" y="4" width="2" height="8" rx="0.6" />
    </>
  ),
  next: (
    <>
      <path d="M4.5 4 10 8 4.5 12Z" />
      <line x1="11" y1="4" x2="11" y2="12" />
    </>
  ),
  disc: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="1.2" />
    </>
  ),
  radio: (
    <>
      <path d="M4 6.2 12.5 2.9" />
      <rect x="2" y="6" width="12" height="7.5" rx="1.5" />
      <circle cx="10.4" cy="9.75" r="1.9" />
      <line x1="4.4" y1="8.7" x2="6.9" y2="8.7" />
      <line x1="4.4" y1="11" x2="6.9" y2="11" />
    </>
  ),
  folder: <path d="M2 4h4l1.3 1.6H14v7.4H2z" />,
  'folder-open': (
    <>
      <path d="M2 13V4h4l1.3 1.6H13v1.9" />
      <path d="M2 13l1.7-5.5h11L13 13H2z" />
    </>
  ),
  file: (
    <>
      <path d="M4 2.5h4.5L12 6v7.5H4z" />
      <polyline points="8.5 2.5 8.5 6 12 6" />
    </>
  ),
  'file-text': (
    <>
      <path d="M4 2.5h4.5L12 6v7.5H4z" />
      <polyline points="8.5 2.5 8.5 6 12 6" />
      <line x1="6" y1="8.75" x2="10" y2="8.75" />
      <line x1="6" y1="11" x2="9" y2="11" />
    </>
  ),
  'file-image': (
    <>
      <path d="M4 2.5h4.5L12 6v7.5H4z" />
      <polyline points="8.5 2.5 8.5 6 12 6" />
      <circle cx="6.7" cy="8.4" r="0.75" />
      <path d="M5.5 12l1.9-2.1 1.2 1.3 0.9-1 1.4 1.8" />
    </>
  ),
  'file-code': (
    <>
      <path d="M4 2.5h4.5L12 6v7.5H4z" />
      <polyline points="8.5 2.5 8.5 6 12 6" />
      <polyline points="6.6 8.2 5.4 9.6 6.6 11" />
      <polyline points="9.4 8.2 10.6 9.6 9.4 11" />
    </>
  ),
  terminal: (
    <>
      <polyline points="3.5 5.5 6.5 8 3.5 10.5" />
      <line x1="8" y1="11" x2="12.5" y2="11" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4" />
      <line x1="10" y1="10" x2="13.5" y2="13.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M12.6 8a4.6 4.6 0 1 1-1.4-3.3" />
      <polyline points="12.9 3.4 12.9 5.6 10.7 5.6" />
    </>
  ),
  close: (
    <>
      <line x1="4" y1="4" x2="12" y2="12" />
      <line x1="12" y1="4" x2="4" y2="12" />
    </>
  ),
  more: (
    <>
      <circle cx="3.5" cy="8" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  sun: (
    <>
      <circle cx="8" cy="8" r="3" />
      <line x1="8" y1="1.5" x2="8" y2="3" />
      <line x1="8" y1="13" x2="8" y2="14.5" />
      <line x1="1.5" y1="8" x2="3" y2="8" />
      <line x1="13" y1="8" x2="14.5" y2="8" />
      <line x1="3.4" y1="3.4" x2="4.5" y2="4.5" />
      <line x1="11.5" y1="11.5" x2="12.6" y2="12.6" />
      <line x1="12.6" y1="3.4" x2="11.5" y2="4.5" />
      <line x1="4.5" y1="11.5" x2="3.4" y2="12.6" />
    </>
  ),
  moon: <path d="M13 9.3A5.2 5.2 0 0 1 6.7 3 5.6 5.6 0 1 0 13 9.3Z" />
}

interface Props {
  name: IconName
  size?: number
  className?: string
}

export default function Icon({ name, size = 16, className }: Props): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {paths[name]}
    </svg>
  )
}
