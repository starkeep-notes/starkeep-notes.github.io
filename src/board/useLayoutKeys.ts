import { useEffect } from 'react'
import type { Note } from '../data/types'
import type { BoardActions } from './useBoardActions'
import type { BoardCardsView } from './useBoardCards'
import type { CardDrop } from './cardOrder'
import { boardCardLayout, boardCardLayoutPatch } from './boardPlacement'
import { measureGrid, visibleSpan, widthForSpan } from './gridResize'

/** Arrow keys move the selected card within its group; with Shift they resize it. */
export function useLayoutKeys(
  selectedCardId: string,
  { boardCards, visibleGroupCards }: BoardCardsView,
  { updateBoardCard }: BoardActions,
  onMove: (card: Note, drop: CardDrop) => void,
) {
  useEffect(() => {
    if (!selectedCardId) return
    const onLayoutKeyDown = (event: KeyboardEvent) => {
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      )
        return
      const card = boardCards.find((item) => item.id === selectedCardId)
      if (!card) return
      if (!event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault()
        const items = visibleGroupCards(card.groupId)
        const forward = event.key === 'ArrowDown'
        const neighbour = items[items.findIndex((item) => item.id === card.id) + (forward ? 1 : -1)]
        if (neighbour)
          onMove(card, {
            groupId: card.groupId,
            target: { cardId: neighbour.id, side: forward ? 'after' : 'before' },
          })
        return
      }
      if (!event.shiftKey) return
      event.preventDefault()
      const { width, height } = boardCardLayout(card)
      const change = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        const next = Math.max(1, Math.min(3, height + change))
        if (next !== height) void updateBoardCard(card, boardCardLayoutPatch(card, { height: next }))
        return
      }
      // Skip widths that would look the same on a narrow board or a phone.
      const element = document.querySelector(`[data-board-card-id="${CSS.escape(card.id)}"]`)
      const grid = element?.closest('.board-widget-grid')
      if (!grid) return
      const columns = measureGrid(grid)
      const next = widthForSpan('card', visibleSpan('card', width, columns) + change, columns, width)
      if (next !== width) void updateBoardCard(card, boardCardLayoutPatch(card, { width: next }))
    }
    document.addEventListener('keydown', onLayoutKeyDown)
    return () => document.removeEventListener('keydown', onLayoutKeyDown)
  }, [selectedCardId, boardCards, visibleGroupCards, updateBoardCard, onMove])
}
