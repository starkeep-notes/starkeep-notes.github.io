import type { FineSizeStep, Note } from '../data/types'

/** Widths are quarters of the row, and heights are rows. */
export const CARD_WIDTHS = [
  { value: 1, label: 'Small' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Large' },
  { value: 4, label: 'Full' },
] as const
export const CARD_HEIGHTS = [
  { value: 1, label: 'Short' },
  { value: 2, label: 'Medium' },
  { value: 3, label: 'Tall' },
] as const

const NAMED_WIDTHS: Record<string, number> = { tiny: 1, small: 1, medium: 2, large: 3, wide: 3 }
const NAMED_HEIGHTS: Record<string, number> = { short: 1, medium: 2, tall: 3 }

const stepNumber = (size: unknown, maximum: number) => {
  const step = typeof size === 'string' ? Number(/^step-([1-9])$/.exec(size)?.[1]) : NaN
  return step <= maximum ? step : undefined
}

/** Saved widths are eighths of the row (`step-1` to `step-8`) or an older name; each becomes the nearest quarter. */
export function cardWidth(size: Note['widgetSize'] | Note['boardSize'], fallback: number): number {
  const step = stepNumber(size, 8)
  return step ? Math.ceil(step / 2) : (NAMED_WIDTHS[String(size)] ?? fallback)
}

/** Saved heights are `step-1` to `step-5` or an older name. The three in the middle looked alike. */
export function cardHeight(size: Note['boardHeight'], fallback: number): number {
  const step = stepNumber(size, 5)
  return step ? (step === 1 ? 1 : step === 5 ? 3 : 2) : (NAMED_HEIGHTS[String(size)] ?? fallback)
}

export const cardWidthValue = (width: number) => `step-${width * 2}` as FineSizeStep
export const cardHeightValue = (height: number) =>
  `step-${height * 2 - 1}` as NonNullable<Note['boardHeight']>

export const boardCardClasses = (note: Note, width: number, height: number) =>
  `${note.isWidget ? `board-widget-card preview-${note.widgetStyle ?? 'cream'}` : 'board-card board-note-card'} card-width-${width} card-height-${height}`
