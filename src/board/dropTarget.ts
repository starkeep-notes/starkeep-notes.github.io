import type { CardDrop } from './cardOrder'

export type Point = { x: number; y: number }
type Rect = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom' | 'width' | 'height'>
/** The line showing where a card will land, in window coordinates. */
export type DropLine = { left: number; top: number; width: number; height: number }
export type DropTarget = { drop: CardDrop; line: DropLine }

/** Half the space between cards, so a line sits in the middle of the gap. */
const HALF_GAP = 9
const LINE_WIDTH = 4

/** Marks an element as a place to drop cards; an empty group ID means the ungrouped area. */
export const dropAreaProps = (groupId: string) => ({ 'data-drop-group': groupId })

/** Cards that fill their row are stacked, so their halves are top and bottom instead of left and right. */
export const isStacked = (card: Rect, gridWidth: number) => card.width > gridWidth * 0.95

export function dropSide(point: Point, card: Rect, stacked: boolean): 'before' | 'after' {
  const past = stacked ? point.y > card.top + card.height / 2 : point.x > card.left + card.width / 2
  return past ? 'after' : 'before'
}

/** The card whose edge is within a gap's width of the point, or -1. */
export function nearestCard(point: Point, cards: readonly Rect[]): number {
  let nearest = -1
  let shortest = HALF_GAP * 2
  cards.forEach((card, index) => {
    const distance = Math.hypot(
      Math.max(card.left - point.x, 0, point.x - card.right),
      Math.max(card.top - point.y, 0, point.y - card.bottom),
    )
    if (distance >= shortest) return
    nearest = index
    shortest = distance
  })
  return nearest
}

/** Where a card dragged to this point of the page would land; null outside every drop area. */
export function findDropTarget(point: Point, draggedId: string): DropTarget | null {
  const under = document.elementFromPoint(point.x, point.y)
  const area = under?.closest<HTMLElement>('[data-drop-group]')
  if (!under || !area) return null
  const groupId = area.dataset.dropGroup || undefined
  const grid = area.querySelector<HTMLElement>('.board-widget-grid')
  const cards = grid ? [...grid.querySelectorAll<HTMLElement>('[data-board-card-id]')] : []
  const rects = cards.map((card) => card.getBoundingClientRect())
  if (grid?.contains(under)) {
    const cardUnder = under.closest<HTMLElement>('[data-board-card-id]')
    const index = cardUnder ? cards.indexOf(cardUnder) : nearestCard(point, rects)
    const cardId = cards[index]?.dataset.boardCardId
    if (cardId === draggedId) return null
    if (cardId) {
      const stacked = isStacked(rects[index], grid.clientWidth)
      const side = dropSide(point, rects[index], stacked)
      return {
        drop: { groupId, target: { cardId, side } },
        line: lineBeside(rects[index], side, stacked, grid.getBoundingClientRect()),
      }
    }
  }
  const last = rects.at(-1)
  const box = grid?.getBoundingClientRect()
  if (last && grid && box && last.bottom <= box.bottom + HALF_GAP && last.top >= box.top - HALF_GAP)
    return { drop: { groupId }, line: lineBeside(last, 'after', isStacked(last, grid.clientWidth), box) }
  // No card to put the line beside: the group is empty or collapsed, or its last card is scrolled away.
  const bounds = area.getBoundingClientRect()
  return {
    drop: { groupId },
    line: {
      left: bounds.left + 8,
      top: bounds.bottom - 8 - LINE_WIDTH,
      width: bounds.width - 16,
      height: LINE_WIDTH,
    },
  }
}

function lineBeside(card: Rect, side: 'before' | 'after', stacked: boolean, grid: Rect): DropLine {
  const offset = side === 'before' ? -HALF_GAP - LINE_WIDTH / 2 : HALF_GAP - LINE_WIDTH / 2
  // Keep to the visible part of a card in a scrolling group.
  const top = Math.max(card.top, grid.top)
  const bottom = Math.min(card.bottom, grid.bottom)
  if (stacked) {
    const edge = side === 'before' ? card.top : card.bottom
    return {
      left: card.left,
      top: Math.min(Math.max(edge + offset, grid.top - HALF_GAP), grid.bottom + HALF_GAP - LINE_WIDTH),
      width: card.width,
      height: LINE_WIDTH,
    }
  }
  return {
    left: (side === 'before' ? card.left : card.right) + offset,
    top,
    width: LINE_WIDTH,
    height: Math.max(0, bottom - top),
  }
}
