import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import {
  pointerWithin,
  useSensor,
  useSensors,
  type DndContextProps,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import type { Note } from '../data/types'
import type { CardDrop } from './cardOrder'
import { CardMouseSensor, CardTouchSensor } from './cardSensors'
import { findDropTarget, type DropTarget, type Point } from './dropTarget'

const mouseOptions = { activationConstraint: { distance: 6 } }
const touchOptions = { activationConstraint: { delay: 250, tolerance: 8 } }
/** The share of the window or group, at each edge, where holding a card scrolls it. */
const scrollEdge = { x: 0.05, y: 0.08 }
/** Moves are announced by the board once saved; dnd-kit's own messages would read out card IDs. */
const accessibility: DndContextProps['accessibility'] = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
}

const sameTarget = (a: DropTarget | null, b: DropTarget | null) => JSON.stringify(a) === JSON.stringify(b)

/** Dragging a card: what is dragged, where it would land, and the props for the board's `DndContext`. */
export function useCardDrag(cards: readonly Note[], onDrop: (card: Note, drop: CardDrop) => void) {
  const [draggedId, setDraggedId] = useState('')
  const [target, setTarget] = useState<DropTarget | null>(null)
  const shownTarget = useRef<DropTarget | null>(null)
  const pointer = useRef<Point | null>(null)
  useLayoutEffect(() => {
    if (!draggedId) return
    const update = () => {
      const next = pointer.current && findDropTarget(pointer.current, draggedId)
      if (sameTarget(shownTarget.current, next)) return
      shownTarget.current = next
      setTarget(next)
    }
    const onMouseMove = (event: MouseEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY }
      update()
    }
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) return
      pointer.current = { x: touch.clientX, y: touch.clientY }
      update()
    }
    // Escape only cancels the drag, and other keys must not act on the board meanwhile.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.preventDefault()
      else event.stopPropagation()
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('scroll', update, true)
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('keydown', onKeyDown, true)
      pointer.current = null
      shownTarget.current = null
    }
  }, [draggedId])
  // Without this a group keeps scrolling after the card has left it.
  const canScroll = useCallback((element: Element) => {
    if (element === document.scrollingElement || !pointer.current) return true
    const { x, y } = pointer.current
    const { left, right, top, bottom } = element.getBoundingClientRect()
    return x >= left && x <= right && y >= top && y <= bottom
  }, [])
  const finish = () => {
    setDraggedId('')
    setTarget(null)
  }
  const draggedCard = cards.find((card) => card.id === draggedId)
  return {
    draggedCard,
    target,
    contextProps: {
      sensors: useSensors(useSensor(CardMouseSensor, mouseOptions), useSensor(CardTouchSensor, touchOptions)),
      // Only decides which group scrolls at its edges; `findDropTarget` decides where the card lands.
      collisionDetection: pointerWithin,
      autoScroll: { canScroll, threshold: scrollEdge },
      accessibility,
      onDragStart: ({ active }: DragStartEvent) => setDraggedId(String(active.id)),
      onDragCancel: finish,
      onDragEnd: ({ active }: DragEndEvent) => {
        const card = cards.find((item) => item.id === active.id)
        if (card && shownTarget.current) onDrop(card, shownTarget.current.drop)
        finish()
      },
    } satisfies DndContextProps,
  }
}
