import { useEffect, useState, type RefObject } from 'react'
import type { GridSize } from './gridResize'

/** Which card or group is selected, and the size previewed while dragging its corner. */
export function useBoardSelection(
  cardRefs: RefObject<Map<string, HTMLElement>>,
  groupRefs: RefObject<Map<string, HTMLElement>>,
  /** True while the editor covers the board, where Escape belongs to the editor. */
  covered = false,
) {
  const [selectedCardId, setSelectedCardId] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [resizePreview, setResizePreview] = useState<{ key: string; size: GridSize } | null>(null)
  const selectCard = (id: string) => {
    setSelectedCardId(id)
    setSelectedGroupId('')
  }
  const selectGroup = (id: string) => {
    setSelectedGroupId(id)
    setSelectedCardId('')
  }
  const deselectCard = () => setSelectedCardId('')
  const previewResize = (key: string, size?: GridSize) => setResizePreview(size ? { key, size } : null)
  const sizeOf = (key: string, saved: GridSize) => (resizePreview?.key === key ? resizePreview.size : saved)
  useEffect(() => {
    if (!selectedCardId && !selectedGroupId) return
    const clearSelection = () => {
      setSelectedCardId('')
      setSelectedGroupId('')
      setResizePreview(null)
    }
    const dismissOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target
      if (
        !(target instanceof Element) ||
        !target.closest('.board-note-card, .board-widget-card, .board-widget-group')
      )
        clearSelection()
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (covered || event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      const cardId = selectedCardId
      const groupId = selectedGroupId
      clearSelection()
      requestAnimationFrame(() =>
        (cardId
          ? cardRefs.current.get(cardId)
          : groupId
            ? groupRefs.current.get(groupId)
            : undefined
        )?.focus(),
      )
    }
    document.addEventListener('pointerdown', dismissOnOutsidePointer)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismissOnOutsidePointer)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [selectedCardId, selectedGroupId, cardRefs, groupRefs, covered])
  return {
    selectedCardId,
    selectedGroupId,
    selectCard,
    selectGroup,
    deselectCard,
    previewResize,
    sizeOf,
  }
}

export type BoardSelection = ReturnType<typeof useBoardSelection>
