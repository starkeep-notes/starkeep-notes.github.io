import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { BOARD_OUTSIDE_DROP_ID } from './boardGroupDisplay'

/** Dropping a card here, outside every group, ungroups it. */
export function BoardCardsSurface({ children }: { children: ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: BOARD_OUTSIDE_DROP_ID })
  return (
    <div ref={setNodeRef} className={`board-cards-surface ${isOver ? 'is-outside-drop-active' : ''}`}>
      {children}
    </div>
  )
}
