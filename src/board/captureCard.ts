import type { DocumentBlock, InlinePart } from '../document/widgetDocument'
import type { Note } from '../data/types'

const TITLE_LENGTH = 60

const literal = (text: string): InlinePart[] => (text ? [{ type: 'text', text }] : [])

const listItem = (line: string) => {
  const match = line.match(/^\s*(?:([-*])|\d+[.)])\s+(.*)$/)
  return match && { ordered: !match[1], text: match[2] }
}

/** Keep typed text literal, so symbols such as * or [ are never read as syntax. Only lists are recognized. */
function captureBlocks(lines: string[]): DocumentBlock[] {
  const blocks: DocumentBlock[] = []
  lines.forEach((line, index) => {
    const item = listItem(line)
    const previous = blocks.at(-1)
    if (!item) blocks.push({ type: 'text', id: `text-${index}`, parts: literal(line) })
    else if (previous?.type === 'list' && previous.ordered === item.ordered)
      previous.items.push(literal(item.text))
    else
      blocks.push({ type: 'list', id: `list-${index}`, ordered: item.ordered, items: [literal(item.text)] })
  })
  return blocks
}

function shorten(text: string): string {
  if (text.length <= TITLE_LENGTH) return text
  const cut = text.slice(0, TITLE_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > TITLE_LENGTH / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** Turn typed text into a card. A note's first line is its title; a widget shows all of its text. */
export function captureCard(text: string, asWidget: boolean): Pick<Note, 'title' | 'content'> | null {
  const lines = text.replace(/\r\n?/g, '\n').trim().split('\n')
  const first = listItem(lines[0])?.text.trim() ?? lines[0].trim()
  if (!first) return null
  const title = shorten(first)
  const titleSaysItAll = !asWidget && title === first && !listItem(lines[0])
  const body = titleSaysItAll ? lines.slice(1).join('\n').replace(/^\n+/, '').split('\n') : lines
  return { title, content: { type: 'document', blocks: captureBlocks(body) } }
}
