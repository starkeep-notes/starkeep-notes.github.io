import { describe, expect, it } from 'vitest'
import { matchesQuery, shortcutFor } from './shortcuts'

const press = (key: string, extra = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  isComposing: false,
  ...extra,
})

describe('shortcuts', () => {
  it('maps single keys, with caps lock on or off', () => {
    expect(shortcutFor(press('n'), false)).toBe('newNote')
    expect(shortcutFor(press('W'), false)).toBe('newWidget')
    expect(shortcutFor(press('/'), false)).toBe('search')
    expect(shortcutFor(press('x'), false)).toBeNull()
  })

  it('accepts / on keyboards that need Shift for it', () => {
    expect(shortcutFor(press('/', { shiftKey: true }), false)).toBe('search')
  })

  it('opens the menu with Ctrl or Command, even while typing', () => {
    expect(shortcutFor(press('k', { ctrlKey: true }), true)).toBe('menu')
    expect(shortcutFor(press('k', { metaKey: true }), true)).toBe('menu')
  })

  it('leaves typing, browser shortcuts and held keys alone', () => {
    expect(shortcutFor(press('n'), true)).toBeNull()
    expect(shortcutFor(press('n', { ctrlKey: true }), false)).toBeNull()
    expect(shortcutFor(press('w', { metaKey: true }), false)).toBeNull()
    expect(shortcutFor(press('n', { altKey: true }), false)).toBeNull()
    expect(shortcutFor(press('n', { repeat: true }), false)).toBeNull()
    expect(shortcutFor(press('n', { isComposing: true }), false)).toBeNull()
  })

  it('matches words in any order and ignores case', () => {
    expect(matchesQuery('Balcony plans: order jasmine', 'jasmine BALCONY')).toBe(true)
    expect(matchesQuery('Balcony plans', 'balcony roof')).toBe(false)
    expect(matchesQuery('Anything', ' ')).toBe(true)
  })
})
