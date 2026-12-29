import { describe, expect, it } from 'vitest'
import { cardHeight, cardHeightValue, cardWidth, cardWidthValue } from './boardLayout'
import {
  boardCardBoardId,
  boardCardBoardMovePatch,
  boardCardLayout,
  boardCardLayoutPatch,
  boardCardMode,
  boardCardOrder,
  boardCardOrderPatch,
  nextBoardCardOrder,
} from './boardPlacement'
import type { Note } from '../data/types'

describe('card sizes', () => {
  it('reads every saved width as the nearest of four', () => {
    expect(([1, 2, 3, 4, 5, 6, 7, 8] as const).map((step) => cardWidth(`step-${step}`, 1))).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4,
    ])
    expect((['tiny', 'small', 'medium', 'large', 'wide'] as const).map((name) => cardWidth(name, 4))).toEqual(
      [1, 1, 2, 3, 3],
    )
  })

  it('reads every saved height as one of three', () => {
    expect(([1, 2, 3, 4, 5] as const).map((step) => cardHeight(`step-${step}`, 1))).toEqual([1, 2, 2, 2, 3])
    expect((['short', 'medium', 'tall'] as const).map((name) => cardHeight(name, 1))).toEqual([1, 2, 3])
  })

  it('reads back the sizes it saves', () => {
    expect([1, 2, 3, 4].map((width) => cardWidth(cardWidthValue(width), 0))).toEqual([1, 2, 3, 4])
    expect([1, 2, 3].map((height) => cardHeight(cardHeightValue(height), 0))).toEqual([1, 2, 3])
  })

  it('falls back when a size is missing or unexpected', () => {
    expect([undefined, 2 as never, 'step-9' as never].map((size) => cardWidth(size, 2))).toEqual([2, 2, 2])
    expect([undefined, 2 as never, 'step-6' as never].map((size) => cardHeight(size, 3))).toEqual([3, 3, 3])
  })

  it('starts widgets with buttons, fields or a list tall enough to use', () => {
    const widget = (type: 'counter' | 'countdown' | 'pick' | 'stocks'): Note => ({
      id: type,
      title: type,
      isWidget: true,
      content: { type: 'document', blocks: [{ id: 'a', type, label: 'Label', count: 0 } as never] },
      createdAt: 0,
      updatedAt: 0,
    })
    expect(boardCardLayout(widget('counter')).height).toBe(3)
    expect(boardCardLayout(widget('pick')).height).toBe(3)
    expect(boardCardLayout(widget('stocks')).height).toBe(3)
    expect(boardCardLayout(widget('countdown')).height).toBe(2)
    expect(boardCardLayout({ ...widget('counter'), widgetHeight: 'short' }).height).toBe(1)
  })

  it('reads and updates either legacy board layout shape through one card abstraction', () => {
    const note: Note = {
      id: 'note',
      title: 'Note',
      content: { type: 'document', blocks: [] },
      boardId: 'board-note',
      boardSize: 'medium',
      boardHeight: 'short',
      createdAt: 0,
      updatedAt: 0,
    }
    const widget: Note = {
      ...note,
      isWidget: true,
      boardId: 'legacy-board',
      widgetBoardId: 'board-widget',
      widgetSize: 'large',
      widgetHeight: 'tall',
    }

    expect(boardCardMode(note)).toBe('note')
    expect(boardCardLayout(note)).toEqual({ boardId: 'board-note', width: 2, height: 1 })
    expect(boardCardLayout(widget)).toEqual({ boardId: 'board-widget', width: 3, height: 3 })
    expect(boardCardLayoutPatch(note, { boardId: 'next', width: 4, height: 2 })).toEqual({
      boardId: 'next',
      boardSize: 'step-8',
      boardHeight: 'step-3',
    })
    expect(boardCardLayoutPatch(widget, { boardId: 'next', width: 1, height: 3 })).toEqual({
      widgetBoardId: 'next',
      widgetSize: 'step-2',
      widgetHeight: 'step-5',
    })
    expect(boardCardBoardId({ ...widget, widgetBoardId: undefined })).toBe('legacy-board')
    expect(widget.boardId).toBe('legacy-board')
    expect(boardCardOrder(note)).toBe(note.createdAt)
    expect(boardCardOrder({ ...widget, widgetOrder: 4 })).toBe(4)
    expect(boardCardOrderPatch(2)).toEqual({ widgetOrder: 2 })
    expect(nextBoardCardOrder([note, { ...widget, widgetOrder: 7 }])).toBe(8)
    expect(boardCardBoardMovePatch(widget, 'board-widget', 'replacement')).toEqual({
      widgetBoardId: 'replacement',
    })
    expect(boardCardBoardMovePatch(widget, 'legacy-board', 'replacement')).toEqual({ boardId: 'replacement' })
  })
})
