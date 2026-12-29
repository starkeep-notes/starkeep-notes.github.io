import { describe, expect, it } from 'vitest'
import { plainContent, plainText } from '../editor/editorDraft'
import { captureCard } from './captureCard'

const text = (value: string) => [{ type: 'text', text: value }]

describe('quick capture', () => {
  it('ignores empty text', () => {
    expect(captureCard('  \n ', false)).toBeNull()
  })

  it('uses a single line as the note title, with an empty body', () => {
    const card = captureCard('  Buy jasmine ', false)
    expect(card?.title).toBe('Buy jasmine')
    expect(card?.content).toMatchObject({ blocks: [{ type: 'text' }] })
    expect(plainText(card!.content)).toBe('')
  })

  it('puts the remaining lines in the note body', () => {
    const card = captureCard('Balcony\r\n\r\nMeasure the rail\n- jasmine\n- hooks', false)
    expect(card?.title).toBe('Balcony')
    expect(card?.content).toMatchObject({
      blocks: [
        { type: 'text', parts: text('Measure the rail') },
        { type: 'list', ordered: false, items: [text('jasmine'), text('hooks')] },
      ],
    })
  })

  it('shortens a long first line but keeps all of it in the body', () => {
    const long = 'A thought that runs on for much longer than any sensible title should ever run'
    const card = captureCard(long, false)
    expect(card?.title).toBe('A thought that runs on for much longer than any sensible…')
    expect(plainText(card!.content)).toBe(long)
  })

  it('keeps the first item when the text starts with a list', () => {
    const card = captureCard('1. milk\n2. eggs', false)
    expect(card?.title).toBe('milk')
    expect(card?.content).toMatchObject({
      blocks: [{ type: 'list', ordered: true, items: [text('milk'), text('eggs')] }],
    })
  })

  it('shows all of the text in a widget', () => {
    const card = captureCard('I have a tote bag.\nOn the bus', true)
    expect(card?.title).toBe('I have a tote bag.')
    expect(plainText(card!.content)).toBe('I have a tote bag.\nOn the bus')
  })

  it('does not read typed symbols as formatting', () => {
    const card = captureCard('Sums\n2 *3* 4 and **bold**', false)
    expect(card?.content).toMatchObject({ blocks: [{ parts: text('2 *3* 4 and **bold**') }] })
    expect(plainContent(plainText(card!.content))).toMatchObject({
      blocks: [{ parts: text('2 *3* 4 and **bold**') }],
    })
  })
})
