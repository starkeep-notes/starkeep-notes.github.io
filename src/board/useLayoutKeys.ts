import { useEffect } from 'react'
import type { BoardActions } from './useBoardActions'
import type { BoardCardsView } from './useBoardCards'
import { boardCardLayout, boardCardLayoutPatch } from './boardPlacement'

/** Arrow keys move the selected card within its group; with Shift they resize it. */
export function useLayoutKeys(
  selectedCardId: string,
  { boardCards, groupCards }: BoardCardsView,
  { saveCardOrder, updateBoardCard }: BoardActions,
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
        const items = groupCards(card.groupId)
        const index = items.findIndex((item) => item.id === card.id)
        const next = Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowUp' ? -1 : 1)))
        if (index !== next) {
          const [moved] = items.splice(index, 1)
          items.splice(next, 0, moved)
          void saveCardOrder(items, card.groupId)
        }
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
  }, [selectedCardId, boardCards, groupCards, saveCardOrder, updateBoardCard])
}
