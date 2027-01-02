import { isPhone } from '../app/usePhone'

export type GridSize = { width: number; height: number }
/** Cards are quarters of their row; groups are a number of columns. */
export type ResizeKind = 'card' | 'group'

/** `phone` is the phone layout, where only small cards share a row. */
export type GridColumns = { columns: number; phone?: boolean }

/** How many columns a width covers in a grid that currently shows 1, 2 or 4 of them. Matches the CSS. */
export function visibleSpan(kind: ResizeKind, width: number, { columns, phone }: GridColumns): number {
  if (kind === 'card' && phone) return Math.min(width, columns)
  return kind === 'card' ? Math.ceil((width * columns) / 4) : Math.min(width, columns)
}

/** The width for a number of columns, or the current width when it already covers that many. */
export function widthForSpan(kind: ResizeKind, span: number, grid: GridColumns, current: number): number {
  const { columns, phone } = grid
  const next = Math.max(1, Math.min(columns, span))
  if (visibleSpan(kind, current, grid) === next) return current
  if (kind === 'card' && phone) return next === 1 ? 1 : 4
  return kind === 'card' ? (next * 4) / columns : next
}

/** The size after pulling the corner this far, so that every change is one the grid can show. */
export function resizeByDrag(
  kind: ResizeKind,
  start: GridSize,
  distance: { x: number; y: number },
  grid: GridColumns & { columnPitch: number; rowPitch: number },
): GridSize {
  const span = visibleSpan(kind, start.width, grid) + Math.round(distance.x / grid.columnPitch)
  const height = start.height + Math.round(distance.y / grid.rowPitch)
  return {
    width: widthForSpan(kind, span, grid, start.width),
    height: Math.max(1, Math.min(3, height)),
  }
}

/** The columns and spacing a grid shows right now. */
export function measureGrid(grid: Element) {
  const style = getComputedStyle(grid)
  const columns = style.gridTemplateColumns.split(' ').length
  const gap = parseFloat(style.columnGap) || 0
  return { columns, gap, columnPitch: (grid.clientWidth + gap) / columns, phone: isPhone() }
}
