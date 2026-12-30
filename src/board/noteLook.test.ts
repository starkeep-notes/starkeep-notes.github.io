import { describe, expect, it } from 'vitest'
import { noteLook, titleLines } from './noteLook'
import { parseWidgetDocument, type DocumentAst, type DocumentBlock } from '../document/widgetDocument'

const doc = (...blocks: DocumentBlock[]): DocumentAst => ({ type: 'document', blocks })
const text = (value: string, id = 't'): DocumentBlock => ({
  type: 'text',
  id,
  parts: value ? [{ type: 'text', text: value }] : [],
})
const list = (...items: string[]): DocumentBlock => ({
  type: 'list',
  id: 'l',
  ordered: false,
  items: items.map((item) => [{ type: 'text', text: item }]),
})
const image: DocumentBlock = { type: 'image', id: 'i', src: 'data:image/png;base64,AA==', alt: 'A picture' }
const kind = (title: string, ...blocks: DocumentBlock[]) => noteLook(title, doc(...blocks))?.kind ?? null
const long = 'We took the slow train and arrived after dark. '.repeat(6)

describe('note looks', () => {
  it('puts a picture first, wherever it is and whatever else there is', () => {
    expect(noteLook('A', doc(image, text(long)))).toMatchObject({ kind: 'cover', image, pictureFirst: true })
    expect(noteLook('A', doc(list('a'), image))).toMatchObject({ kind: 'cover', pictureFirst: false })
    expect(noteLook('A', doc(text(''), image))).toMatchObject({ pictureFirst: true })
  })

  it('calls a note a list when the list is most of it', () => {
    expect(kind('Shopping', list('Oat milk', 'Two lemons'))).toBe('list')
    expect(kind('Shopping', text('For Sunday:'), list('Oat milk', 'Two lemons'))).toBe('list')
    expect(kind('Trip', text(long), list('Oat milk'))).toBe('long')
    expect(kind('Trip', text('A sentence about it all.'), list('Milk'))).toBeNull()
    expect(kind('Nothing listed', list(''))).toBeNull()
  })

  it('writes big when the title and text are at most 60 characters', () => {
    expect(kind('Call grandma')).toBe('short')
    expect(kind('a'.repeat(30), text('b'.repeat(30)))).toBe('short')
    expect(kind('a'.repeat(30), text('b'.repeat(31)))).toBeNull()
    expect(kind('Heading', { type: 'heading', id: 'h', level: 2, parts: [] })).toBeNull()
    expect(kind('Goal', { type: 'metric', id: 'm', label: 'Done', value: '1' })).toBeNull()
  })

  it('leaves unnamed and empty notes as they are', () => {
    for (const title of ['', '  ', 'Untitled note']) {
      expect(kind(title)).toBeNull()
      expect(kind(title, text('Milk'))).toBeNull()
    }
  })

  it('gives long text a large first letter only when it starts with a plain paragraph', () => {
    expect(kind('Trip', text(long))).toBe('long')
    expect(kind('Trip', text('a'.repeat(240)))).toBeNull()
    expect(kind('Trip', text('Étude. ' + long))).toBe('long')
    for (const start of ['“', '"', "'", '3 ', '🌊 ', '- ', '中'])
      expect(kind('Trip', text(start + long))).toBeNull()
    expect(kind('Trip', { type: 'heading', id: 'h', level: 1, parts: [] }, text(long))).toBeNull()
    expect(noteLook('Trip', parseWidgetDocument(`{{notes.total}} ${long}`))).toBeNull()
    expect(noteLook('Trip', parseWidgetDocument(`**Bold** ${long}`))).toEqual({ kind: 'long' })
  })

  it('works out how wide a title is on one to four lines without breaking words', () => {
    const [one, two, three, four] = titleLines('A map of quiet benches')
    expect(one).toBeGreaterThan(two)
    expect(two).toBeGreaterThan(three)
    expect(three).toBeGreaterThanOrEqual(four)
    expect(four).toBeGreaterThanOrEqual(titleLines('benches')[0])
    expect(new Set(titleLines('Supercalifragilistic')).size).toBe(1)
    expect(titleLines('漢字漢字')[3]).toBe(titleLines('漢')[0])
  })
})
