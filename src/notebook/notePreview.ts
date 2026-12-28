import type { Note } from '../data/types'
import { serializeWidgetDocument } from '../document/widgetDocument'

export const notePreview = (content: Note['content']) =>
  serializeWidgetDocument(content).trim() || 'Empty note'
