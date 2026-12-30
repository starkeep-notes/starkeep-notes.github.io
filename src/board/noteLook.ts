import type { DocumentBlock, ImageBlock, InlinePart } from '../document/widgetDocument'
import type { Note } from '../data/types'

/** Title and text together, at most, for big centred writing. */
const SHORT_LENGTH = 60
/** A note with more text than this gets a large first letter. */
const LONG_LENGTH = 240

/** How a note card shows its text on the board. `null` is the ordinary card. */
export type NoteLook =
  /** `pictureFirst` says that no text comes before the picture, so none is lost by giving it room. */
  | { kind: 'cover'; image: ImageBlock; pictureFirst: boolean }
  | { kind: 'list' }
  /** `lines` are the title's widths on one to four lines, and `under` the height its text needs. */
  | { kind: 'short'; lines: number[]; under: number }
  | { kind: 'long' }
  | null

const partsText = (parts: InlinePart[]) =>
  parts.map((part) => (part.type === 'text' ? part.text : (part.source ?? `{{${part.key}}}`))).join('')

/** Roughly what a block says, for measuring how much text a note has. */
function blockText(block: DocumentBlock): string {
  if (block.type === 'text' || block.type === 'heading') return partsText(block.parts).trim()
  if (block.type === 'list') return block.items.map((item) => partsText(item).trim()).join('')
  if (block.type === 'metric') return `${block.label}${block.value}`
  if (block.type === 'progress') return `${block.label}${block.value}${block.maximum}`
  if (block.type === 'lifeAdaptation') return block.result
  if (block.type === 'image') return ''
  return block.label
}

const length = (text: string) => [...text].length

/** Widths of the letters of the card title font, in ems. They lean wide, so that the words fit. */
function letterWidth(letter: string): number {
  if (/[ .,:;'’!|ijlI]/.test(letter)) return 0.27
  if (/[ftr()[\]"“”-]/.test(letter)) return 0.33
  if (/[mwMW@%]/.test(letter)) return 0.72
  if (/[A-Z0-9]/.test(letter)) return 0.52
  return /[\u0020-\u024f]/.test(letter) ? 0.41 : 1.1
}

/** The narrowest width that holds the title on at most 1, 2, 3 and 4 lines, breaking only between words. */
export function titleLines(title: string): number[] {
  // Chinese, Japanese and Korean can break after any character.
  const words =
    title.match(/[\u3000-\u9fff\uac00-\ud7af\uff00-\uff60]|[^\s\u3000-\u9fff\uac00-\ud7af\uff00-\uff60]+/g) ??
    []
  const widths = words.map((word) => [...word].reduce((sum, letter) => sum + letterWidth(letter), 0))
  const narrowest = (from: number, lines: number): number => {
    let line = 0
    let best = Infinity
    for (let to = from; to < widths.length; to++) {
      line += widths[to] + (to > from ? letterWidth(' ') : 0)
      if (to === widths.length - 1) best = Math.min(best, line)
      else if (lines > 1) best = Math.min(best, Math.max(line, narrowest(to + 1, lines - 1)))
    }
    return widths.length ? best : 0
  }
  return [1, 2, 3, 4].map((lines) => Math.round(narrowest(0, lines) * 100) / 100)
}

/** A large first letter suits an ordinary paragraph, not a quote mark, a number, an emoji or a live value. */
function startsWithLetter(block: DocumentBlock): boolean {
  if (block.type !== 'text') return false
  const first = block.parts.find((part) => part.type !== 'text' || part.text.trim())
  return (
    first?.type === 'text' && /^(?=\p{L})[\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}]/u.test(first.text.trim())
  )
}

/** Decides how a note card looks from what is in it. The first that fits wins. */
export function noteLook(title: string, content: Note['content']): NoteLook {
  const { blocks } = content
  const texts = blocks.map(blockText)
  const imageAt = blocks.findIndex((block) => block.type === 'image')
  if (imageAt >= 0)
    return {
      kind: 'cover',
      image: blocks[imageAt] as ImageBlock,
      pictureFirst: texts.slice(0, imageAt).every((text) => !text),
    }

  const total = texts.reduce((sum, text) => sum + length(text), 0)
  const listed = blocks.reduce((sum, block, at) => sum + (block.type === 'list' ? length(texts[at]) : 0), 0)
  if (listed * 2 > total) return { kind: 'list' }

  const name = title.trim()
  const named = name !== '' && name !== 'Untitled note'
  if (named && blocks.every((block) => block.type === 'text') && length(name) + total <= SHORT_LENGTH) {
    // About 22 characters fit on a line of the narrowest card.
    const under = texts.reduce((sum, text) => sum + Math.ceil(length(text) / 22), 0)
    return { kind: 'short', lines: titleLines(name), under: under && under * 22 + 10 }
  }

  if (total > LONG_LENGTH && startsWithLetter(blocks[0])) return { kind: 'long' }
  return null
}
