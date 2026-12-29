import { useState } from 'react'
import { createPortal } from 'react-dom'
import { DragOverlay } from '@dnd-kit/core'
import type { Note } from '../data/types'
import { BoardCardContent } from './BoardCardContent'
import { boardCardClasses } from './boardLayout'
import { boardCardLayout } from './boardPlacement'
import type { DropLine } from './dropTarget'

/** The copy of a card that follows the pointer, and the line showing where the card will land. */
export function CardDragLayer({ card, notes, line }: { card?: Note; notes: Note[]; line?: DropLine }) {
  return createPortal(
    <>
      <DragOverlay dropAnimation={null} style={{ pointerEvents: 'none' }}>
        {card && <DragCopy key={card.id} card={card} notes={notes} />}
      </DragOverlay>
      {line && <div className="card-drop-line" style={line} aria-hidden="true" />}
    </>,
    document.body,
  )
}

function DragCopy({ card, notes }: { card: Note; notes: Note[] }) {
  // Note colours follow their place in the grid, which the copy has left.
  const [backgroundColor] = useState(() => {
    const original = document.querySelector(`[data-board-card-id="${CSS.escape(card.id)}"]`)
    return original ? getComputedStyle(original).backgroundColor : undefined
  })
  const { width, height } = boardCardLayout(card)
  return (
    <article
      className={`${boardCardClasses(card, width, height)} board-card-copy`}
      data-monogram={[...card.title.trim()][0]?.toUpperCase() ?? ''}
      data-pinned={Boolean(card.widgetPinned)}
      style={{ backgroundColor }}
      aria-hidden="true"
      inert
    >
      <BoardCardContent note={card} notes={notes} />
    </article>
  )
}
