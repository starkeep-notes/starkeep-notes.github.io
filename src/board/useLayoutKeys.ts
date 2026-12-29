import { useEffect } from 'react'
import type { Note } from '../data/types'
import type { BoardActions } from './useBoardActions'
import type { BoardCardsView } from './useBoardCards'
import type { CardDrop } from './cardOrder'
import { boardCardLayout, boardCardLayoutPatch } from './boardPlacement'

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
      const maxWidth = card.isWidget ? 8 : 6
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        void updateBoardCard(
          card,
          boardCardLayoutPatch(card, {
            width: Math.max(1, Math.min(maxWidth, width + (event.key === 'ArrowLeft' ? -1 : 1))),
          }),
        )
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown')
        void updateBoardCard(
          card,
          boardCardLayoutPatch(card, {
            height: Math.max(1, Math.min(5, height + (event.key === 'ArrowUp' ? -1 : 1))),
          }),
        )
    }
    document.addEventListener('keydown', onLayoutKeyDown)
    return () => document.removeEventListener('keydown', onLayoutKeyDown)
  }, [selectedCardId, boardCards, visibleGroupCards, updateBoardCard, onMove])
}
