import type { Note, NoteStyle } from '../data/types'

type Choices = { [Part in keyof NoteStyle]: readonly { value: NoteStyle[Part]; label: string }[] }

/** Everything the Style panel offers, in the order it shows them. The first of each is the plain one. */
export const NOTE_STYLE_CHOICES: Choices = {
  paper: [
    { value: 'plain', label: 'Plain' },
    { value: 'ledger', label: 'Ledger' },
    { value: 'grid', label: 'Grid' },
    { value: 'frame', label: 'Frame' },
    { value: 'airmail', label: 'Airmail' },
    { value: 'band', label: 'Band' },
    { value: 'leaf', label: 'Leaf' },
    { value: 'hills', label: 'Hills' },
    { value: 'initial', label: 'Initial' },
    { value: 'torn', label: 'Torn' },
  ],
  colour: [
    { value: 'white', label: 'White' },
    { value: 'butter', label: 'Butter' },
    { value: 'rose', label: 'Rose' },
    { value: 'mint', label: 'Mint' },
    { value: 'sky', label: 'Sky' },
    { value: 'kraft', label: 'Kraft' },
  ],
  ink: [
    { value: 'dark', label: 'Dark' },
    { value: 'navy', label: 'Navy' },
    { value: 'sepia', label: 'Sepia' },
    { value: 'green', label: 'Green' },
  ],
  sticker: [
    { value: 'none', label: 'None' },
    { value: 'star', label: 'Star' },
    { value: 'sprig', label: 'Sprig' },
    { value: 'heart', label: 'Heart' },
    { value: 'moon', label: 'Moon' },
    { value: 'clip', label: 'Clip' },
    { value: 'tape', label: 'Tape' },
    { value: 'postmark', label: 'Postmark' },
    { value: 'coffee', label: 'Coffee' },
  ],
}

export const PLAIN_STYLE: NoteStyle = { paper: 'plain', colour: 'white', ink: 'dark', sticker: 'none' }

/** The colours a note nobody has styled can get. */
const SOFT_COLOURS = ['butter', 'rose', 'mint', 'sky'] as const

/** Reads a saved style part by part: whatever is missing, unknown or damaged counts as plain. */
function readNoteStyle(saved: unknown): NoteStyle {
  const parts = (typeof saved === 'object' && saved !== null ? saved : {}) as Record<string, unknown>
  const read = <Part extends keyof NoteStyle>(part: Part): NoteStyle[Part] => {
    return NOTE_STYLE_CHOICES[part].find(({ value }) => value === parts[part])?.value ?? PLAIN_STYLE[part]
  }
  return { paper: read('paper'), colour: read('colour'), ink: read('ink'), sticker: read('sticker') }
}

/** Always the same colour for the same note, wherever its card is. */
function softColour(id: string): NoteStyle['colour'] {
  let hash = 0
  for (const letter of id) hash = (Math.imul(hash, 31) + letter.codePointAt(0)!) >>> 0
  // Ids that differ only at the end would otherwise get their colours in turn.
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d) >>> 0
  return SOFT_COLOURS[(hash >>> 16) % SOFT_COLOURS.length]
}

const isStyled = (note: Pick<Note, 'noteStyle'>) => note.noteStyle !== undefined

/** The style a note's card is drawn with. Until one is chosen that is plain paper in a soft colour. */
export const noteStyle = (note: Pick<Note, 'id' | 'noteStyle'>): NoteStyle =>
  isStyled(note) ? readNoteStyle(note.noteStyle) : { ...PLAIN_STYLE, colour: softColour(note.id) }

/** What a note's card tells the stylesheets about its style. */
export function notePaperProps(note: Pick<Note, 'id' | 'noteStyle'>) {
  const { paper, colour, ink, sticker } = noteStyle(note)
  return {
    'data-paper': paper,
    'data-colour': colour,
    'data-ink': ink,
    'data-sticker': sticker,
    'data-styled': isStyled(note) || undefined,
  }
}

export const sameStyle = (a: NoteStyle, b: NoteStyle) =>
  a.paper === b.paper && a.colour === b.colour && a.ink === b.ink && a.sticker === b.sticker

/** The big letter of the Initial paper: the first letter or number of the title. */
export const paperInitial = (title: string) => /[\p{L}\p{N}]/u.exec(title)?.[0].toUpperCase() ?? '✦'
