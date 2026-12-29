import { useDraggable } from '@dnd-kit/core'
import type { Board, BoardGroup, Note } from '../data/types'
import { BoardCardContent } from './BoardCardContent'
import { ResizeEdgeHandle } from './ResizeEdgeHandle'
import { CardToolbar, type CardActions } from './CardToolbar'
import { boardCardLayoutPatch } from './boardPlacement'
import { boardCardClasses, HEIGHT_STEPS, NOTE_WIDTH_STEPS, WIDGET_WIDTH_STEPS } from './boardLayout'

type Props = {
  note: Note
  notes: Note[]
  boards: Board[]
  groups: BoardGroup[]
  selected: boolean
  /** False during a drag, when the toolbar would cover places to drop the card. */
  showToolbar: boolean
  resizing: boolean
  resizeWidth: number
  resizeHeight: number
  actions: CardActions
  onSelect: () => void
  onResizePreview: (axis: 'width' | 'height', value: number) => void
  onResizeEnd: (axis: 'width' | 'height') => void
  onRef: (element: HTMLElement | null) => void
}

export function BoardCard({
  note,
  notes,
  boards,
  groups,
  selected,
  showToolbar,
  resizing,
  resizeWidth,
  resizeHeight,
  actions,
  onSelect,
  onResizePreview,
  onResizeEnd,
  onRef,
}: Props) {
  const { onEdit, onUpdate } = actions
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: note.id })
  const isWidget = Boolean(note.isWidget)
  const key = isWidget ? 'widget' : 'note'
  const widthSteps = isWidget ? WIDGET_WIDTH_STEPS : NOTE_WIDTH_STEPS
  const setCardRef = (element: HTMLElement | null) => {
    setNodeRef(element)
    onRef(element)
  }
  const classes = boardCardClasses(note, resizeWidth, resizeHeight)
  return (
    <article
      ref={setCardRef}
      data-monogram={[...note.title.trim()][0]?.toUpperCase() ?? ''}
      data-pinned={Boolean(note.widgetPinned)}
      data-board-card-id={note.id}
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
      className={`${classes} ${selected ? 'selected' : ''} ${resizing ? 'resize-mode' : ''} ${isDragging ? 'is-dragging' : ''}`}
    >
      {showToolbar && (
        <CardToolbar
          note={note}
          boards={boards}
          groups={groups}
          resizing={resizing}
          width={resizeWidth}
          height={resizeHeight}
          widthSteps={widthSteps}
          {...actions}
        />
      )}
      <BoardCardContent
        note={note}
        notes={notes}
        onOpen={onEdit}
        onContentChange={(content) => onUpdate({ content })}
      />
      {resizing && (
        <>
          <ResizeEdgeHandle
            axis="horizontal"
            label={note.title}
            value={resizeWidth}
            maximum={widthSteps.length}
            onPreview={(value) => onResizePreview('width', value)}
            onCommit={(value) => onUpdate(boardCardLayoutPatch(note, { width: value }))}
            onEnd={() => onResizeEnd('width')}
          />
          <ResizeEdgeHandle
            axis="vertical"
            label={note.title}
            value={resizeHeight}
            maximum={HEIGHT_STEPS.length}
            onPreview={(value) => onResizePreview('height', value)}
            onCommit={(value) => onUpdate(boardCardLayoutPatch(note, { height: value }))}
            onEnd={() => onResizeEnd('height')}
          />
        </>
      )}
    </article>
  )
}
