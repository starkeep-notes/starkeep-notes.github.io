import type { Note } from '../data/types'
import { serializeWidgetDocument } from '../document/widgetDocument'

export const noteText = (content: Note['content']) => serializeWidgetDocument(content).trim()

/** A note's text. Only a note with neither text nor a name of its own says that it is empty. */
export const notePreview = ({ title, content }: Pick<Note, 'title' | 'content'>) =>
  noteText(content) || (['', 'Untitled note'].includes(title.trim()) ? 'Empty note' : '')
