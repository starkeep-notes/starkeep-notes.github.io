import type { PointerEvent as ReactPointerEvent } from 'react'
import { measureGrid, resizeByDrag, type GridSize, type ResizeKind } from './gridResize'

/** The height of a card row, as in the stylesheet. */
const CARD_ROW = 112
/** Groups grow with their cards, so this is only a comfortable distance to pull. */
const GROUP_PITCH = 110

/**
 * The corner that resizes a selected card or group, one column or row at a time. It is for pointers only;
 * the card's menu, the group's own controls and Shift with the arrow keys do the same without one.
 */
export function ResizeCorner({
  kind,
  size,
  onPreview,
  onCommit,
}: {
  kind: ResizeKind
  size: GridSize
  /** Called with nothing when the resize is over. */
  onPreview: (size?: GridSize) => void
  onCommit: (size: GridSize) => void
}) {
  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const grid = event.currentTarget.closest(kind === 'card' ? '.board-widget-grid' : '.board-widget-groups')
    if (event.button !== 0 || !grid) return
    event.preventDefault()
    event.stopPropagation()
    const { pointerId, clientX, clientY } = event
    const columns = measureGrid(grid)
    const measures = { ...columns, rowPitch: kind === 'card' ? CARD_ROW + columns.gap : GROUP_PITCH }
    let latest = size
    event.currentTarget.setPointerCapture(pointerId)
    const stop = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('keydown', onKeyDown, true)
      onPreview()
    }
    const onMove = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return
      latest = resizeByDrag(kind, size, { x: move.clientX - clientX, y: move.clientY - clientY }, measures)
      onPreview(latest)
    }
    const onUp = (up: PointerEvent) => {
      if (up.pointerId !== pointerId) return
      if (latest.width !== size.width || latest.height !== size.height) onCommit(latest)
      stop()
    }
    // Escape puts the size back and leaves the selection alone.
    const onKeyDown = (key: KeyboardEvent) => {
      key.stopPropagation()
      if (key.key === 'Escape') stop()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('keydown', onKeyDown, true)
  }
  return (
    <span
      className="resize-corner"
      title="Drag to resize"
      aria-hidden="true"
      data-card-control
      onPointerDown={onPointerDown}
      onClick={(event) => event.stopPropagation()}
    />
  )
}
