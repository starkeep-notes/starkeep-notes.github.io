import { describe, expect, it } from 'vitest'
import type { Note, NoteStyle } from '../data/types'
import { draftPatch } from '../editor/editorDraft'
import { duplicateCard } from './duplicateCard'
import { NOTE_STYLE_CHOICES, noteStyle, paperInitial, PLAIN_STYLE } from './noteStyle'

const botanical: NoteStyle = { paper: 'leaf', colour: 'white', ink: 'green', sticker: 'sprig' }
const note: Note = {
  id: 'note-1',
  title: 'A note',
  content: { type: 'document', blocks: [] },
  createdAt: 1,
  updatedAt: 1,
}
const read = (saved: unknown) => noteStyle({ id: 'note-1', noteStyle: saved as NoteStyle })

describe('reading a note style', () => {
  it('keeps every choice the panel offers', () => {
    for (const [part, choices] of Object.entries(NOTE_STYLE_CHOICES))
      for (const { value } of choices)
        expect(read({ ...botanical, [part]: value })).toEqual({ ...botanical, [part]: value })
  })

  it('reads damaged parts as plain and keeps the others', () => {
    const saved = { paper: 'velvet', colour: 'mint', ink: 7, sticker: 'moon', extra: true }
    const copy = structuredClone(saved)
    expect(read(saved)).toEqual({ paper: 'plain', colour: 'mint', ink: 'dark', sticker: 'moon' })
    expect(saved).toEqual(copy)
    expect(read({ paper: 'torn' })).toEqual({ ...PLAIN_STYLE, paper: 'torn' })
    expect(read({ paper: ['leaf'], colour: 'constructor', ink: '__proto__', sticker: '' })).toEqual(
      PLAIN_STYLE,
    )
  })

  it.each([null, 'leaf', 3, true, []])('reads %j as plain', (saved) => {
    expect(read(saved)).toEqual(PLAIN_STYLE)
  })
})

describe('notes nobody has styled', () => {
  it('get plain paper in a colour that depends only on the id', () => {
    const style = noteStyle(note)
    expect(style).toEqual({ ...PLAIN_STYLE, colour: style.colour })
    expect(
      noteStyle({ ...note, title: 'Other', groupId: 'g', widgetOrder: 9, updatedAt: 5 } as Note),
    ).toEqual(style)
  })

  it('share the soft colours out about evenly', () => {
    const counts = new Map<string, number>()
    for (let index = 0; index < 400; index++) {
      const { colour } = noteStyle({ id: `7c1f0f3a-0000-4000-8000-${String(index).padStart(12, '0')}` })
      counts.set(colour, (counts.get(colour) ?? 0) + 1)
    }
    expect([...counts.keys()].sort()).toEqual(['butter', 'mint', 'rose', 'sky'])
    expect(Math.min(...counts.values())).toBeGreaterThan(60)
  })
})

describe('a style stays with its note', () => {
  it('when the card is duplicated', () => {
    const copy = duplicateCard({ ...note, isWidget: true, noteStyle: botanical }, 4, 9)
    expect(copy).toMatchObject({ noteStyle: botanical, widgetOrder: 4, createdAt: 9, updatedAt: 9 })
    expect(copy.id).not.toBe(note.id)
    expect(duplicateCard(note, 4)).not.toHaveProperty('noteStyle')
  })

  it('when the editor turns it into a widget and back', () => {
    const styled: Note = { ...note, noteStyle: botanical }
    const switchMode = (current: Note, isWidget: boolean): Note => ({
      ...current,
      ...draftPatch(current, { title: current.title, content: current.content, isWidget }, 2),
    })
    expect(switchMode(switchMode(styled, true), false).noteStyle).toEqual(botanical)
  })
})

it('takes the Initial paper’s letter from the title', () => {
  expect(paperInitial('the lighthouse')).toBe('T')
  expect(paperInitial('“élan” vital')).toBe('É')
  expect(paperInitial('👩‍🌾 2 fields')).toBe('2')
  expect(paperInitial('!!!')).toBe('✦')
})
