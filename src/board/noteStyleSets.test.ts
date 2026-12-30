import { describe, expect, it } from 'vitest'
import { noteStyle, PLAIN_STYLE, sameStyle } from './noteStyle'
import { STYLE_SETS, styleName, SURPRISES, surpriseStyle } from './noteStyleSets'

const start = { ...PLAIN_STYLE, colour: 'mint' } as const

describe('Surprise me', () => {
  it('can pick every combination, and nothing else', () => {
    const picks = SURPRISES.map((_, at) => surpriseStyle(start, () => at / SURPRISES.length))
    expect(picks).toEqual(SURPRISES)
    expect(surpriseStyle(start, () => 0.999999)).toBe(SURPRISES.at(-1))
  })

  it('never picks the style the note already has', () => {
    for (const current of SURPRISES)
      for (let at = 0; at < SURPRISES.length; at++)
        expect(
          sameStyle(
            surpriseStyle(current, () => at / SURPRISES.length),
            current,
          ),
        ).toBe(false)
  })

  it('has no doubles, no plain note and no unknown values', () => {
    expect(new Set(SURPRISES.map((item) => JSON.stringify(item))).size).toBe(SURPRISES.length)
    for (const item of SURPRISES) {
      expect(sameStyle(item, PLAIN_STYLE)).toBe(false)
      expect(noteStyle({ id: 'x', noteStyle: item })).toEqual(item)
    }
  })
})

it('names a set only when every part matches', () => {
  expect(STYLE_SETS.map((set) => styleName(set.style))).toEqual(STYLE_SETS.map((set) => `Set: ${set.name}`))
  expect(styleName({ ...PLAIN_STYLE, sticker: 'moon' })).toBe('Your own mix')
})
