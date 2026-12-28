export type ShortcutAction = 'menu' | 'newNote' | 'newWidget' | 'search'

type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'repeat' | 'isComposing'
>

/** Single keys only work when nobody is typing; Ctrl+K (⌘K on a Mac) works everywhere. */
export function shortcutFor(event: KeyPress, busy: boolean): ShortcutAction | null {
  if (event.repeat || event.isComposing || event.altKey) return null
  const key = event.key.toLowerCase()
  if (event.ctrlKey || event.metaKey) return key === 'k' && !event.shiftKey ? 'menu' : null
  if (busy) return null
  if (key === '/') return 'search'
  if (event.shiftKey) return null
  return key === 'n' ? 'newNote' : key === 'w' ? 'newWidget' : null
}

/** True while someone is typing, or while a dialog covers the page. */
export function isBusy(target: EventTarget | null): boolean {
  if (document.querySelector('[role="dialog"], dialog[open]')) return true
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/** Every typed word must appear somewhere, in any order. */
export function matchesQuery(text: string, query: string): boolean {
  const haystack = text.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word))
}
