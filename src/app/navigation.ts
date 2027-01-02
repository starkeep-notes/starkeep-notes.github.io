export const navigation = [
  { label: 'Board', path: '/', icon: '▤' },
  { label: 'All notes', path: '/notes', icon: '☰' },
  { label: 'Widgets', path: '/widgets', icon: '✦' },
  { label: 'Collections', path: '/collections', icon: '▦' },
  { label: 'Web references', path: '/references', icon: '↗' },
  { label: 'Trash', path: '/trash', icon: '♻' },
  { label: 'Backup & recovery', path: '/backup', icon: '⇅' },
]

/** On phones the first three have a place in the bottom bar, and the others are behind More. */
export const barPages = navigation.slice(0, 3)
export const morePages = navigation.slice(3)

/** Whether a page, or a card opened from it, is showing. The board's cards live under `/board`. */
export const isPageOpen = (path: string, pathname: string): boolean =>
  path === '/'
    ? pathname === '/' || isPageOpen('/board', pathname)
    : pathname === path || pathname.startsWith(`${path}/`)
