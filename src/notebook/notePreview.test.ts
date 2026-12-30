import { describe, expect, it } from 'vitest'
import { parseWidgetDocument } from '../document/widgetDocument'
import { notePreview } from './notePreview'

const preview = (title: string, text: string) => notePreview({ title, content: parseWidgetDocument(text) })

describe('note preview', () => {
  it('says a note is empty only when it has no name of its own either', () => {
    expect(preview('Untitled note', '')).toBe('Empty note')
    expect(preview('', '  ')).toBe('Empty note')
    expect(preview('Buy stamps', '')).toBe('')
    expect(preview('Untitled note', 'Hello')).toBe('Hello')
  })
})
