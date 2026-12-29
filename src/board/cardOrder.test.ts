import { describe, expect, it } from 'vitest'
import type { Note } from '../data/types'
import { planCardMove, type CardDrop } from './cardOrder'

const card = (id: string, order: number, groupId?: string): Note => ({
  id,
  title: id,
  content: { type: 'document', blocks: [] },
  groupId,
  widgetOrder: order,
  createdAt: 0,
  updatedAt: 0,
})

/** `A B C D` ungrouped and `X Y` in group `g`; group `empty` has no cards. */
const cards = [
  ...['A', 'B', 'C', 'D'].map((id, index) => card(id, index)),
  ...['X', 'Y'].map((id, index) => card(id, index, 'g')),
]
const groupCards = (groupId: string | undefined) => cards.filter((item) => item.groupId === groupId)

const plan = (id: string, drop: CardDrop | null) =>
  planCardMove(
    cards.find((item) => item.id === id)!,
    drop,
    groupCards,
  )
const orderIn = (id: string, drop: CardDrop) =>
  plan(id, drop)
    .filter((item) => item.groupId === drop.groupId)
    .sort((a, b) => a.order - b.order)
    .map((item) => item.id)
    .join(' ')
const beside = (cardId: string, side: 'before' | 'after', groupId?: string): CardDrop => ({
  groupId,
  target: { cardId, side },
})

describe('planCardMove', () => {
  it('moves a card forward', () => {
    expect(orderIn('A', beside('B', 'after'))).toBe('B A C D')
    expect(orderIn('A', beside('C', 'before'))).toBe('B A C D')
    expect(orderIn('A', beside('C', 'after'))).toBe('B C A D')
  })

  it('moves a card backward', () => {
    expect(orderIn('D', beside('B', 'before'))).toBe('A D B C')
    expect(orderIn('D', beside('B', 'after'))).toBe('A B D C')
  })

  it('moves a card to the first and last places', () => {
    expect(orderIn('C', beside('A', 'before'))).toBe('C A B D')
    expect(orderIn('A', beside('D', 'after'))).toBe('B C D A')
    expect(orderIn('A', { groupId: undefined })).toBe('B C D A')
  })

  it('moves a card between groups and renumbers both', () => {
    const drop = beside('Y', 'before', 'g')
    expect(orderIn('B', drop)).toBe('X B Y')
    expect(plan('B', drop).filter((item) => item.groupId === undefined)).toEqual([
      { id: 'A', groupId: undefined, order: 0 },
      { id: 'C', groupId: undefined, order: 1 },
      { id: 'D', groupId: undefined, order: 2 },
    ])
  })

  it('takes a card out of its group', () => {
    expect(orderIn('X', beside('A', 'after'))).toBe('A X B C D')
  })

  it('puts a card at the end of a group dropped on as a whole, such as a collapsed or empty one', () => {
    expect(orderIn('A', { groupId: 'g' })).toBe('X Y A')
    expect(orderIn('A', { groupId: 'empty' })).toBe('A')
  })

  it('changes nothing without a target or when the card stays in place', () => {
    expect(plan('B', null)).toEqual([])
    expect(plan('B', beside('B', 'after'))).toEqual([])
    expect(plan('B', beside('A', 'after'))).toEqual([])
    expect(plan('B', beside('C', 'before'))).toEqual([])
    expect(plan('D', { groupId: undefined })).toEqual([])
  })

  it('keeps cards hidden by a search in order when a card lands beside a visible one', () => {
    // A search shows only A and D, so B and C are hidden between them.
    expect(orderIn('A', beside('D', 'after'))).toBe('B C D A')
    expect(orderIn('D', beside('A', 'after'))).toBe('A D B C')
    expect(orderIn('D', beside('A', 'before'))).toBe('D A B C')
  })
})
