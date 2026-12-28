import type { Note } from './types'
import { serializeWidgetDocument } from './widgetDocument'

export const notePreview = (content: Note['content']) =>
  serializeWidgetDocument(content).trim() || 'Empty note'
