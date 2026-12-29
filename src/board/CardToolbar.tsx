import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Board, BoardGroup, Note } from '../data/types'
import { CardMenu, type CardMenuSection } from './CardMenu'
import { boardCardBoardId, boardCardLayoutPatch } from './boardPlacement'
import { fineSizeValue, HEIGHT_STEPS } from './boardLayout'

const GAP = 8

export type CardActions = {
  onEdit: () => void
  onUpdate: (patch: Partial<Note>) => void
  /** Moves the card to the end of a group, or of the ungrouped cards. */
  onMove: (groupId: string | undefined) => void
  onTrash: () => void
  onDuplicate: () => void
  onResize: () => void
}

/**
 * The selected card's actions, floating beside the card. It is a popover, so it comes right after its card
 * in the tab order, yet nothing that scrolls or clips can cut it off.
 */
export function CardToolbar({
  note,
  boards,
  groups,
  resizing,
  width,
  height,
  widthSteps,
  onEdit,
  onUpdate,
  onMove,
  onTrash,
  onDuplicate,
  onResize,
}: CardActions & {
  note: Note
  boards: Board[]
  groups: BoardGroup[]
  resizing: boolean
  width: number
  height: number
  widthSteps: readonly number[]
}) {
  const ref = useRef<HTMLDivElement>(null)
  // After every render, because the browser closes a popover when its card moves in the page.
  useLayoutEffect(() => {
    const toolbar = ref.current
    if (!toolbar) return
    if (toolbar.showPopover && !toolbar.matches(':popover-open')) toolbar.showPopover()
    placeToolbar(toolbar)
  })
  useEffect(() => {
    const toolbar = ref.current
    const card = toolbar?.parentElement
    if (!toolbar || !card) return
    const update = () => placeToolbar(toolbar)
    const observer = new ResizeObserver(update)
    observer.observe(card)
    const surface = card.closest('.board-cards-surface')
    if (surface) observer.observe(surface)
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [])
  const boardId = boardCardBoardId(note)
  const inGroup = groups.some((group) => group.id === note.groupId)
  const sections: CardMenuSection[] = [
    {
      id: 'size',
      items: [{ id: 'resize', label: resizing ? 'Done resizing' : 'Resize', run: onResize }],
    },
    {
      id: 'group',
      label: 'Group',
      items: [
        {
          id: 'none',
          label: 'No group',
          checked: !inGroup,
          run: () => {
            if (inGroup) onMove(undefined)
          },
        },
        ...groups.map((group) => ({
          id: group.id,
          label: group.name,
          checked: group.id === note.groupId,
          run: () => {
            if (group.id !== note.groupId) onMove(group.id)
          },
        })),
      ],
    },
    {
      id: 'board',
      label: 'Board',
      items: boards.map((board) => ({
        id: board.id,
        label: board.name,
        checked: board.id === boardId,
        run: () => {
          if (board.id !== boardId)
            onUpdate({ ...boardCardLayoutPatch(note, { boardId: board.id }), groupId: undefined })
        },
      })),
    },
    {
      id: 'card',
      items: note.isWidget
        ? [
            { id: 'duplicate', label: 'Duplicate', run: onDuplicate },
            { id: 'hide', label: 'Hide', danger: true, run: () => onUpdate({ widgetHidden: true }) },
          ]
        : [{ id: 'trash', label: 'Move to trash', danger: true, run: onTrash }],
    },
  ]
  return (
    <div
      ref={ref}
      popover="manual"
      className="card-toolbar"
      role="group"
      aria-label={`${note.title} actions`}
      data-card-control
      onClick={(event) => event.stopPropagation()}
    >
      <button type="button" onClick={onEdit}>
        Edit
      </button>
      {note.isWidget && (
        <button type="button" onClick={() => onUpdate({ widgetPinned: !note.widgetPinned })}>
          {note.widgetPinned ? 'Unpin' : 'Pin'}
        </button>
      )}
      {resizing && (
        <>
          <SizePicker
            label="Width"
            value={width}
            steps={widthSteps}
            onChange={(value) => onUpdate(boardCardLayoutPatch(note, { width: value }))}
          />
          <SizePicker
            label="Height"
            value={height}
            steps={HEIGHT_STEPS}
            onChange={(value) => onUpdate(boardCardLayoutPatch(note, { height: value }))}
          />
          <button type="button" onClick={onResize}>
            Done
          </button>
        </>
      )}
      <CardMenu label={`More actions for ${note.title}`} sections={sections} />
    </div>
  )
}

function SizePicker({
  label,
  value,
  steps,
  onChange,
}: {
  label: string
  value: number
  steps: readonly number[]
  onChange: (value: number) => void
}) {
  return (
    <label>
      <span>{label}</span>
      <select
        value={fineSizeValue(value)}
        onChange={(event) => onChange(Number(event.target.value.slice(5)))}
      >
        {steps.map((step) => (
          <option key={step} value={fineSizeValue(step)}>
            Step {step} of {steps.length}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Above the visible part of the card, or below it when there is no room, and always inside the window. */
function placeToolbar(toolbar: HTMLElement) {
  const card = toolbar.parentElement?.getBoundingClientRect()
  if (!card) return
  const grid = toolbar.closest('.board-widget-grid')?.getBoundingClientRect()
  const top = Math.max(card.top, grid?.top ?? 0, 0)
  const bottom = Math.min(card.bottom, grid?.bottom ?? Infinity, window.innerHeight)
  toolbar.style.visibility = bottom > top ? 'visible' : 'hidden'
  const { offsetWidth, offsetHeight } = toolbar
  const above = top - GAP - offsetHeight
  const below = Math.min(bottom + GAP, window.innerHeight - offsetHeight - GAP)
  const left = Math.min(card.left, window.innerWidth - offsetWidth - GAP)
  toolbar.style.top = `${above >= GAP ? above : below}px`
  toolbar.style.left = `${Math.max(GAP, left)}px`
}
