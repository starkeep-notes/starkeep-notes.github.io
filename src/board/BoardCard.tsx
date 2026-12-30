import { useDraggable } from '@dnd-kit/core'
import type { Board, BoardGroup, Note } from '../data/types'
import { BoardCardContent } from './BoardCardContent'
import { ResizeCorner } from './ResizeCorner'
import type { GridSize } from './gridResize'
import { CardToolbar, type CardActions } from './CardToolbar'
import { boardCardLayoutPatch } from './boardPlacement'
import { boardCardClasses } from './boardLayout'
import { notePaperProps } from './noteStyle'

type Props = {
  note: Note
  notes: Note[]
  boards: Board[]
  groups: BoardGroup[]
  selected: boolean
  /** False during a drag, when the toolbar would cover places to drop the card. */
  showToolbar: boolean
  size: GridSize
  actions: CardActions
  onSelect: () => void
  onResizePreview: (size?: GridSize) => void
  onRef: (element: HTMLElement | null) => void
}

export function BoardCard({
  note,
  notes,
  boards,
  groups,
  selected,
  showToolbar,
  size,
  actions,
  onSelect,
  onResizePreview,
  onRef,
}: Props) {
  const { onEdit, onUpdate } = actions
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: note.id })
  const isWidget = Boolean(note.isWidget)
  const key = isWidget ? 'widget' : 'note'
  const setCardRef = (element: HTMLElement | null) => {
    setNodeRef(element)
    onRef(element)
  }
  const classes = boardCardClasses(note, size.width, size.height)
  return (
    <article
      ref={setCardRef}
      data-monogram={[...note.title.trim()][0]?.toUpperCase() ?? ''}
      data-pinned={Boolean(note.widgetPinned)}
      data-board-card-id={note.id}
      {...(isWidget ? {} : notePaperProps(note))}
      {...listeners}
      tabIndex={0}
      aria-label={`${note.title} ${key}${selected ? ', selected' : ''}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect()
        }
      }}
      className={`${classes} ${selected ? 'selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
    >
      {showToolbar && <CardToolbar note={note} boards={boards} groups={groups} size={size} {...actions} />}
      <BoardCardContent
        note={note}
        notes={notes}
        onOpen={onEdit}
        onContentChange={(content) => onUpdate({ content })}
      />
      {showToolbar && (
        <ResizeCorner
          kind="card"
          size={size}
          onPreview={onResizePreview}
          onCommit={(next) =>
            onUpdate(
              boardCardLayoutPatch(note, {
                width: next.width === size.width ? undefined : next.width,
                height: next.height === size.height ? undefined : next.height,
              }),
            )
          }
        />
      )}
    </article>
  )
}
