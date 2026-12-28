import { describe, expect, it } from 'vitest'
import { draftPatch, plainContent, plainText } from './editorDraft'
import type { Note } from '../data/types'

describe('note/widget draft conversion', () => {
  it('parses raw markdown-like syntax into structured marks and tokens', () => {
    const note = plainContent('Hello **bold** and {{ notes.total }}')
    expect(note.blocks[0]).toMatchObject({
      type: 'text',
      parts: [
        { type: 'text', text: 'Hello ' },
        { type: 'text', text: 'bold', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' and ' },
        { type: 'token', key: 'notes.total', source: '{{ notes.total }}' },
      ],
    })
    expect(plainText(note)).toBe('Hello **bold** and {{ notes.total }}')
  })

  it('keeps widget syntax when switching back to Note', () => {
    const widgetText = 'First line\n[metric: Total | {{ notes.total }}]'
    const note = plainContent(widgetText)
    expect(note.blocks).toHaveLength(2)
    expect(plainText(note)).toBe(widgetText)
    expect(note.type).toBe('document')
  })

  it('preserves actual line breaks, not literal backslash-n, in both directions', () => {
    const syntax = '# Heading\n{{ notes.total }}\n'
    const content = plainContent(syntax)
    expect(content.blocks).toHaveLength(3)
    expect(plainText(content)).toBe('# Heading\n{{ notes.total }}\n')
    expect(plainText(plainContent(''))).toBe('')
  })
})

describe('editor draft patches', () => {
  const content = plainContent('Body')
  const note: Note = {
    id: 'note-1',
    title: 'Old',
    content,
    boardId: 'board-a',
    groupId: 'group-a',
    createdAt: 1,
    updatedAt: 1,
  }
  const draft = { title: 'New', collectionId: '', boardId: 'board-a', content, isWidget: false }

  it('leaves the group alone when the board is unchanged', () => {
    const patch = draftPatch(note, draft, 2)
    expect(patch).toMatchObject({ title: 'New', boardId: 'board-a', updatedAt: 2 })
    expect(patch).not.toHaveProperty('groupId')
  })

  it('clears the group when the note moves to another board', () => {
    const patch = draftPatch(note, { ...draft, boardId: 'board-b' }, 2)
    expect(patch).toMatchObject({ boardId: 'board-b' })
    expect(patch).toHaveProperty('groupId', undefined)
  })

  it('never touches trash state', () => {
    expect(draftPatch({ ...note, deletedAt: 5 }, draft, 2)).not.toHaveProperty('deletedAt')
  })
})
