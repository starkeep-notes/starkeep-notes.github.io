import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { dropAreaProps } from './dropTarget'

/** The ungrouped area. It stays on screen while empty, so cards can always be taken out of a group. */
export function UngroupedCards({
  isEmpty,
  isDropTarget,
  children,
}: {
  isEmpty: boolean
  isDropTarget: boolean
  children: ReactNode
}) {
  return (
    <div
      className={`board-unassigned-cards ${isDropTarget ? 'is-drop-target' : ''}`}
      role="region"
      aria-label="Ungrouped cards"
      {...dropAreaProps('')}
    >
      {isEmpty ? (
        <p className="board-drop-hint">Drop a card here to take it out of its group</p>
      ) : (
        <CardGrid id="ungrouped">{children}</CardGrid>
      )}
    </div>
  )
}

/** Registered with dnd-kit so that a scrolling group scrolls when a card is held at its edge. */
export function CardGrid({ id, children }: { id: string; children: ReactNode }) {
  const { setNodeRef } = useDroppable({ id: `grid:${id}` })
  return (
    <div className="board-grid-area">
      <div ref={setNodeRef} className="board-widget-grid">
        {children}
      </div>
    </div>
  )
}
