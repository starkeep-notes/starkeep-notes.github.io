import { useDraggable } from '@dnd-kit/core'
import type { Board, BoardGroup, Note } from '../data/types'
import { BoardCardContent } from './BoardCardContent'
import { ResizeEdgeHandle } from './ResizeEdgeHandle'
import { boardCardBoardId, boardCardLayoutPatch } from './boardPlacement'
import {
  boardCardClasses,
  fineSizeValue,
  HEIGHT_STEPS,
  NOTE_WIDTH_STEPS,
  WIDGET_WIDTH_STEPS,
} from './boardLayout'

type Props = {
  note: Note
  notes: Note[]
  boards: Board[]
  groups: BoardGroup[]
  selected: boolean
  resizing: boolean
  resizeWidth: number
  resizeHeight: number
  onSelect: () => void
  onEdit: () => void
  onUpdate: (patch: Partial<Note>) => void
  /** Moves the card to the end of a group, or of the ungrouped cards. */
  onMove: (groupId: string | undefined) => void
  onTrash: () => void
  onDuplicate: () => void
  onResize: () => void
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
  resizing,
  resizeWidth,
  resizeHeight,
  onSelect,
  onEdit,
  onUpdate,
  onMove,
  onTrash,
  onDuplicate,
  onResize,
  onResizePreview,
  onResizeEnd,
  onRef,
}: Props) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: note.id })
  const isWidget = Boolean(note.isWidget)
  const key = isWidget ? 'widget' : 'note'
  const widthSteps = isWidget ? WIDGET_WIDTH_STEPS : NOTE_WIDTH_STEPS
  const setCardRef = (element: HTMLElement | null) => {
    setNodeRef(element)
    onRef(element)
  }
  const classes = boardCardClasses(note, resizeWidth, resizeHeight)
  const sharedActions = (
    <>
      <button type="button" className="board-widget-edit" onClick={onEdit}>
        Edit
      </button>
      {isWidget && (
        <button
          type="button"
          className="board-widget-action"
          onClick={() => onUpdate({ widgetPinned: !note.widgetPinned })}
        >
          {note.widgetPinned ? 'Unpin' : 'Pin'}
        </button>
      )}
      <button type="button" className="board-widget-action" onClick={onResize}>
        {resizing ? 'Done resize' : 'Resize'}
      </button>
      {resizing && (
        <>
          <label className={isWidget ? 'widget-size-picker' : 'note-size-picker'}>
            <span>Width</span>
            <select
              value={fineSizeValue(resizeWidth)}
              onChange={(event) =>
                onUpdate(boardCardLayoutPatch(note, { width: Number(event.target.value.slice(5)) }))
              }
            >
              {widthSteps.map((step) => (
                <option key={step} value={fineSizeValue(step)}>
                  Step {step} of {widthSteps.length}
                </option>
              ))}
            </select>
          </label>
          <label className={isWidget ? 'widget-size-picker' : 'note-size-picker'}>
            <span>Height</span>
            <select
              value={fineSizeValue(resizeHeight)}
              onChange={(event) =>
                onUpdate(boardCardLayoutPatch(note, { height: Number(event.target.value.slice(5)) }))
              }
            >
              {HEIGHT_STEPS.map((step) => (
                <option key={step} value={fineSizeValue(step)}>
                  Step {step} of 5
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className="widget-group-picker">
        <span className="sr-only">Move {note.title} to board</span>
        <select
          value={boardCardBoardId(note) ?? ''}
          onChange={(event) =>
            onUpdate({
              ...boardCardLayoutPatch(note, { boardId: event.target.value || undefined }),
              groupId: undefined,
            })
          }
        >
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.name}
            </option>
          ))}
        </select>
      </label>
      <label className="widget-group-picker">
        <span className="sr-only">Group for {note.title}</span>
        <select value={note.groupId ?? ''} onChange={(event) => onMove(event.target.value || undefined)}>
          <option value="">No group</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </select>
      </label>
      {isWidget ? (
        <>
          <button type="button" className="board-widget-action" onClick={onDuplicate}>
            Duplicate
          </button>
          <button
            type="button"
            className="board-widget-action danger"
            onClick={() => onUpdate({ widgetHidden: true })}
          >
            Hide
          </button>
        </>
      ) : (
        <button type="button" className="board-widget-action danger" onClick={onTrash}>
          Trash
        </button>
      )}
    </>
  )
  const actionPanel = selected && (
    <div
      className={isWidget ? 'board-widget-actions' : 'board-note-actions'}
      aria-label={`${note.title} actions`}
      onClick={(event) => event.stopPropagation()}
    >
      {sharedActions}
    </div>
  )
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
      className={`${classes} ${selected ? 'selected layout-editing' : ''} ${resizing ? 'resize-mode' : ''} ${isDragging ? 'is-dragging' : ''}`}
    >
      {actionPanel}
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
