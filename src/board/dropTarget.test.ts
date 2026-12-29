import { describe, expect, it } from 'vitest'
import { dropSide, isStacked, nearestCard } from './dropTarget'

const rect = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
})

describe('drop target', () => {
  it('uses the left and right halves of cards that share a row', () => {
    const card = rect(100, 100, 200, 300)
    expect(isStacked(card, 800)).toBe(false)
    expect(dropSide({ x: 150, y: 390 }, card, false)).toBe('before')
    expect(dropSide({ x: 250, y: 110 }, card, false)).toBe('after')
  })

  it('uses the top and bottom halves of cards that fill a row', () => {
    const card = rect(100, 100, 300, 200)
    expect(isStacked(card, 300)).toBe(true)
    expect(dropSide({ x: 390, y: 150 }, card, true)).toBe('before')
    expect(dropSide({ x: 110, y: 250 }, card, true)).toBe('after')
  })

  it('finds the closest card from a gap, but none from open space', () => {
    const cards = [rect(0, 0, 100, 100), rect(118, 0, 100, 100)]
    expect(nearestCard({ x: 104, y: 50 }, cards)).toBe(0)
    expect(nearestCard({ x: 114, y: 50 }, cards)).toBe(1)
    expect(nearestCard({ x: 300, y: 50 }, cards)).toBe(-1)
  })
})
