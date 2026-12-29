import { useEffect, useState, type RefObject } from 'react'

/** Which card or group is selected or being resized, and the size previewed while dragging an edge. */
export function useBoardSelection(
  cardRefs: RefObject<Map<string, HTMLElement>>,
  groupRefs: RefObject<Map<string, HTMLElement>>,
) {
  const [selectedCardId, setSelectedCardId] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [resizeTarget, setResizeTarget] = useState('')
  const [resizePreview, setResizePreview] = useState<Record<string, number>>({})
  const toggleResize = (key: string) => setResizeTarget((current) => (current === key ? '' : key))
  /** Selecting never starts resizing; it only ends it for anything else. */
  const keepResizing = (key: string) => setResizeTarget((current) => (current === key ? key : ''))
  const selectCard = (id: string) => {
    setSelectedCardId(id)
    setSelectedGroupId('')
    keepResizing(`card:${id}`)
  }
  const selectGroup = (id: string) => {
    setSelectedGroupId(id)
    setSelectedCardId('')
    keepResizing(`group:${id}`)
  }
  const deselectCard = () => setSelectedCardId('')
  const previewResize = (key: string, value: number) =>
    setResizePreview((current) => (current[key] === value ? current : { ...current, [key]: value }))
  const clearResizePreview = (key: string) =>
    setResizePreview((current) => {
      const remaining = { ...current }
      delete remaining[key]
      return remaining
    })
  const resizeValue = (key: string, fallback: number) => resizePreview[key] ?? fallback
  useEffect(() => {
    if (!selectedCardId && !selectedGroupId && !resizeTarget) return
    const clearSelection = () => {
      setSelectedCardId('')
      setSelectedGroupId('')
      setResizeTarget('')
      setResizePreview({})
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
      if (event.key !== 'Escape' || event.defaultPrevented) return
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
  }, [selectedCardId, selectedGroupId, resizeTarget, cardRefs, groupRefs])
  return {
    selectedCardId,
    selectedGroupId,
    resizeTarget,
    selectCard,
    selectGroup,
    deselectCard,
    toggleResize,
    previewResize,
    clearResizePreview,
    resizeValue,
  }
}

export type BoardSelection = ReturnType<typeof useBoardSelection>
