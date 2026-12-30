import type { NoteStyle } from '../data/types'
import { PLAIN_STYLE, sameStyle } from './noteStyle'

const style = (
  paper: NoteStyle['paper'],
  colour: NoteStyle['colour'],
  ink: NoteStyle['ink'],
  sticker: NoteStyle['sticker'],
): NoteStyle => ({ paper, colour, ink, sticker })

/** The ready-made sets at the top of the Style panel. */
export const STYLE_SETS: readonly { name: string; style: NoteStyle }[] = [
  { name: 'Plain', style: PLAIN_STYLE },
  { name: 'Botanical', style: style('leaf', 'white', 'green', 'sprig') },
  { name: 'Airmail', style: style('airmail', 'sky', 'navy', 'postmark') },
  { name: 'Ledger', style: style('ledger', 'white', 'navy', 'clip') },
  { name: 'Gilt', style: style('frame', 'butter', 'dark', 'star') },
  { name: 'Landscape', style: style('hills', 'white', 'sepia', 'none') },
]

/** What Surprise me picks from: combinations chosen by eye, never a free mix. */
export const SURPRISES: readonly NoteStyle[] = [
  ...STYLE_SETS.slice(1).map((set) => set.style),
  style('plain', 'butter', 'dark', 'heart'),
  style('plain', 'mint', 'green', 'moon'),
  style('plain', 'rose', 'sepia', 'tape'),
  style('plain', 'kraft', 'sepia', 'postmark'),
  style('ledger', 'butter', 'sepia', 'coffee'),
  style('ledger', 'mint', 'green', 'none'),
  style('grid', 'white', 'navy', 'tape'),
  style('grid', 'sky', 'navy', 'star'),
  style('frame', 'rose', 'dark', 'heart'),
  style('frame', 'sky', 'navy', 'moon'),
  style('airmail', 'white', 'dark', 'none'),
  style('airmail', 'kraft', 'sepia', 'postmark'),
  style('band', 'white', 'dark', 'none'),
  style('band', 'butter', 'sepia', 'coffee'),
  style('band', 'mint', 'green', 'sprig'),
  style('leaf', 'mint', 'green', 'none'),
  style('leaf', 'butter', 'sepia', 'clip'),
  style('hills', 'sky', 'navy', 'none'),
  style('hills', 'rose', 'sepia', 'moon'),
  style('initial', 'sky', 'navy', 'none'),
  style('initial', 'rose', 'dark', 'heart'),
  style('initial', 'kraft', 'sepia', 'clip'),
  style('torn', 'butter', 'navy', 'tape'),
  style('torn', 'kraft', 'sepia', 'coffee'),
  style('torn', 'white', 'dark', 'clip'),
]

/** A set that goes well together, and always another one than the note has now. */
export function surpriseStyle(current: NoteStyle, random: () => number = Math.random): NoteStyle {
  const others = SURPRISES.filter((item) => !sameStyle(item, current))
  return others[Math.floor(random() * others.length)]
}

/** What the panel says is chosen. */
export function styleName(current: NoteStyle): string {
  const set = STYLE_SETS.find((item) => sameStyle(item.style, current))
  return set ? `Set: ${set.name}` : 'Your own mix'
}
