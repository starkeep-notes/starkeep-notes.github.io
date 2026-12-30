import { describe, expect, it } from 'vitest'
import { resizeByDrag, visibleSpan, widthForSpan } from './gridResize'

const wide = { columns: 4, columnPitch: 300, rowPitch: 130 }
const narrow = { columns: 2, columnPitch: 300, rowPitch: 130 }
const single = { columns: 1, columnPitch: 300, rowPitch: 130 }
const phone = { columns: 2, columnPitch: 188, rowPitch: 126, phone: true }
const tinyPhone = { ...phone, columns: 1, columnPitch: 306 }

describe('resizing on the grid', () => {
  it('covers fewer columns on narrower boards', () => {
    const spans = (columns: number) => [1, 2, 3, 4].map((width) => visibleSpan('card', width, { columns }))
    expect(spans(4)).toEqual([1, 2, 3, 4])
    expect(spans(2)).toEqual([1, 1, 2, 2])
    expect(spans(1)).toEqual([1, 1, 1, 1])
  })

  it('follows the corner one column and one row at a time', () => {
    const start = { width: 2, height: 2 }
    expect(resizeByDrag('card', start, { x: 100, y: 50 }, wide)).toEqual(start)
    expect(resizeByDrag('card', start, { x: 290, y: -120 }, wide)).toEqual({ width: 3, height: 1 })
    expect(resizeByDrag('card', start, { x: 9999, y: 9999 }, wide)).toEqual({ width: 4, height: 3 })
    expect(resizeByDrag('card', start, { x: -9999, y: -9999 }, wide)).toEqual({ width: 1, height: 1 })
  })

  it('only picks widths that look different on a narrow board', () => {
    expect(resizeByDrag('card', { width: 1, height: 2 }, { x: 300, y: 0 }, narrow).width).toBe(4)
    expect(resizeByDrag('card', { width: 4, height: 2 }, { x: -300, y: 0 }, narrow).width).toBe(2)
  })

  it('keeps a width chosen on a wider board when nothing would change here', () => {
    expect(resizeByDrag('card', { width: 3, height: 1 }, { x: 40, y: 130 }, narrow)).toEqual({
      width: 3,
      height: 2,
    })
    expect(resizeByDrag('card', { width: 3, height: 1 }, { x: 900, y: 0 }, single).width).toBe(3)
    expect(widthForSpan('group', 3, narrow, 4)).toBe(4)
  })

  it('sizes groups by columns', () => {
    expect(resizeByDrag('group', { width: 1, height: 2 }, { x: 600, y: 0 }, wide).width).toBe(3)
    expect(resizeByDrag('group', { width: 1, height: 2 }, { x: 300, y: 0 }, narrow).width).toBe(2)
  })

  describe('on phones', () => {
    it('gives every width but the smallest the whole row', () => {
      const spans = (grid: typeof phone) => [1, 2, 3, 4].map((width) => visibleSpan('card', width, grid))
      expect(spans(phone)).toEqual([1, 2, 2, 2])
      expect(spans(tinyPhone)).toEqual([1, 1, 1, 1])
    })

    it('goes between half and full width by pulling the corner', () => {
      expect(resizeByDrag('card', { width: 1, height: 2 }, { x: 120, y: 0 }, phone).width).toBe(4)
      for (const width of [2, 3, 4])
        expect(resizeByDrag('card', { width, height: 2 }, { x: -120, y: 0 }, phone).width).toBe(1)
    })

    it('goes between half and full width a step at a time', () => {
      const step = (width: number, change: number) =>
        widthForSpan('card', visibleSpan('card', width, phone) + change, phone, width)
      expect([1, 2, 3, 4].map((width) => step(width, 1))).toEqual([4, 2, 3, 4])
      expect([1, 2, 3, 4].map((width) => step(width, -1))).toEqual([1, 1, 1, 1])
    })

    it('keeps the saved width when only the height changes', () => {
      for (const grid of [phone, tinyPhone])
        for (const width of [1, 2, 3, 4])
          expect(resizeByDrag('card', { width, height: 1 }, { x: 40, y: 130 }, grid)).toEqual({
            width,
            height: 2,
          })
    })
  })
})
