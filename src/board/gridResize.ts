export type GridSize = { width: number; height: number }
/** Cards are quarters of their row; groups are a number of columns. */
export type ResizeKind = 'card' | 'group'

/** How many columns a width covers in a grid that currently shows 1, 2 or 4 of them. Matches the CSS. */
export function visibleSpan(kind: ResizeKind, width: number, columns: number): number {
  return kind === 'card' ? Math.ceil((width * columns) / 4) : Math.min(width, columns)
}

/** The width for a number of columns, or the current width when it already covers that many. */
export function widthForSpan(kind: ResizeKind, span: number, columns: number, current: number): number {
  const next = Math.max(1, Math.min(columns, span))
  if (visibleSpan(kind, current, columns) === next) return current
  return kind === 'card' ? (next * 4) / columns : next
}

/** The size after pulling the corner this far, so that every change is one the grid can show. */
export function resizeByDrag(
  kind: ResizeKind,
  start: GridSize,
  distance: { x: number; y: number },
  grid: { columns: number; columnPitch: number; rowPitch: number },
): GridSize {
  const span = visibleSpan(kind, start.width, grid.columns) + Math.round(distance.x / grid.columnPitch)
  const height = start.height + Math.round(distance.y / grid.rowPitch)
  return {
    width: widthForSpan(kind, span, grid.columns, start.width),
    height: Math.max(1, Math.min(3, height)),
  }
}

/** The columns and spacing a grid shows right now. */
export function measureGrid(grid: Element) {
  const style = getComputedStyle(grid)
  const columns = style.gridTemplateColumns.split(' ').length
  const gap = parseFloat(style.columnGap) || 0
  return { columns, columnPitch: (grid.clientWidth + gap) / columns }
}
