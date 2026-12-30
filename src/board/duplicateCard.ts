import type { Note } from '../data/types'

/** A copy that keeps the text, size, group and style of the card, but is neither pinned nor hidden. */
export function duplicateCard(note: Note, order: number, now = Date.now()): Note {
  return {
    ...note,
    id: crypto.randomUUID(),
    title: `${note.title} copy`,
    widgetPinned: false,
    widgetHidden: false,
    widgetOrder: order,
    createdAt: now,
    updatedAt: now,
  }
}
