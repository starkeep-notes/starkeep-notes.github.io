import type { JSONContent } from '@tiptap/core'
import type { DocumentAst, DocumentBlock, InlineMark, InlinePart } from '../document/widgetDocument'

const tokenSource = (key: string) => `{{${key}}}`

const inlineContent = (parts: InlinePart[]) =>
  parts.flatMap((part): JSONContent[] => {
    const marks = (part.marks ?? []).map((mark) =>
      mark.type === 'link' ? { type: 'link', attrs: { href: mark.href } } : { type: mark.type },
    )
    if (part.type === 'token')
      return [
        {
          type: 'widgetToken',
          attrs: { key: part.key, source: part.source ?? tokenSource(part.key) },
          marks,
        },
      ]
    return part.text ? [{ type: 'text', text: part.text, marks }] : []
  })

export function documentToTiptap(document: DocumentAst): JSONContent {
  return {
    type: 'doc',
    content: document.blocks.map((block) => {
      if (block.type === 'heading')
        return { type: 'heading', attrs: { level: block.level }, content: inlineContent(block.parts) }
      if (block.type === 'list')
        return {
          type: block.ordered ? 'orderedList' : 'bulletList',
          content: block.items.map((parts) => ({
            type: 'listItem',
            content: [{ type: 'paragraph', content: inlineContent(parts) }],
          })),
        }
      if (block.type === 'metric')
        return {
          type: 'widgetMetric',
          attrs: { label: block.label, value: block.value, source: block.source ?? '' },
        }
      if (block.type === 'progress')
        return {
          type: 'widgetProgress',
          attrs: {
            label: block.label,
            value: block.value,
            maximum: block.maximum,
            source: block.source ?? '',
          },
        }
      if (block.type === 'image')
        return {
          type: 'widgetImage',
          attrs: {
            src: block.src,
            alt: block.alt,
            title: block.title ?? '',
            pageUrl: block.pageUrl ?? '',
            creator: block.creator ?? '',
            creatorUrl: block.creatorUrl ?? '',
            license: block.license ?? '',
            licenseUrl: block.licenseUrl ?? '',
          },
        }
      if (block.type === 'counter')
        return {
          type: 'widgetCounter',
          attrs: { label: block.label, count: block.count, caption: block.caption },
        }
      if (block.type === 'countdown')
        return { type: 'widgetCountdown', attrs: { label: block.label, target: block.target } }
      if (block.type === 'lifeAdaptation')
        return {
          type: 'widgetLifeAdaptation',
          attrs: { when: block.when, wisdom: block.wisdom, response: block.response, result: block.result },
        }
      if (block.type === 'pick')
        return {
          type: 'widgetPick',
          attrs: { label: block.label, result: block.result, options: block.options },
        }
      if (block.type === 'stocks')
        return { type: 'widgetStocks', attrs: { label: block.label, names: block.names } }
      return { type: 'paragraph', content: inlineContent(block.parts) }
    }),
  }
}

type TiptapMark = { type?: InlineMark['type']; attrs?: { href?: string } }
type TiptapPart = {
  type?: string
  text?: string
  attrs?: { key?: string; source?: string }
  marks?: TiptapMark[]
  content?: TiptapPart[]
}
type TiptapBlock = {
  type?: string
  attrs?: {
    level?: number
    label?: string
    value?: string
    maximum?: string
    source?: string
    src?: string
    alt?: string
    title?: string
    pageUrl?: string
    creator?: string
    creatorUrl?: string
    license?: string
    licenseUrl?: string
    count?: number
    caption?: string
    target?: 'friday'
    when?: string
    wisdom?: string
    response?: string
    result?: string
    options?: string[]
    names?: string[]
  }
  content?: TiptapPart[]
}
const inlinePart = (part: TiptapPart): InlinePart => {
  const marks: InlineMark[] | undefined = part.marks?.map((mark) =>
    mark.type === 'link' ? { type: 'link', href: mark.attrs?.href } : { type: mark.type ?? 'bold' },
  )
  return part.type === 'widgetToken'
    ? {
        type: 'token',
        key: part.attrs?.key ?? '',
        source: part.attrs?.source ?? tokenSource(part.attrs?.key ?? ''),
        marks,
      }
    : { type: 'text', text: part.text ?? '', marks }
}
/** The AST stores one line per block, so a hard break starts a new line. */
function inlineLines(content: TiptapPart[] = []): InlinePart[][] {
  const lines: InlinePart[][] = [[]]
  for (const part of content) {
    if (part.type === 'hardBreak') lines.push([])
    else lines.at(-1)!.push(inlinePart(part))
  }
  return lines
}

/** Collect every line in a list item, flattening nested lists rather than dropping them. */
const listItemLines = (item: TiptapPart): InlinePart[][] =>
  (item.content ?? []).flatMap((child) =>
    child.type === 'bulletList' || child.type === 'orderedList'
      ? (child.content ?? []).flatMap(listItemLines)
      : inlineLines(child.content),
  )

export function tiptapToDocument(json: { content?: TiptapBlock[] }): DocumentAst {
  return {
    type: 'document',
    blocks: (json.content ?? []).flatMap((block, index): DocumentBlock | DocumentBlock[] => {
      const id = `${block.type ?? 'text'}-${index}`
      if (block.type === 'heading') {
        const [firstLine, ...otherLines] = inlineLines(block.content)
        return [
          {
            type: 'heading' as const,
            id,
            level: Math.min(3, Math.max(1, block.attrs?.level ?? 1)) as 1 | 2 | 3,
            parts: firstLine,
          },
          ...otherLines.map((parts, line) => ({ type: 'text' as const, id: `${id}-${line + 1}`, parts })),
        ]
      }
      if (block.type === 'bulletList' || block.type === 'orderedList')
        return {
          type: 'list' as const,
          id,
          ordered: block.type === 'orderedList',
          items: (block.content ?? []).flatMap(listItemLines),
        }
      if (block.type === 'widgetMetric')
        return {
          type: 'metric' as const,
          id,
          label: block.attrs?.label ?? '',
          value: block.attrs?.value ?? '',
          source: block.attrs?.source || undefined,
        }
      if (block.type === 'widgetProgress')
        return {
          type: 'progress' as const,
          id,
          label: block.attrs?.label ?? '',
          value: block.attrs?.value ?? '',
          maximum: block.attrs?.maximum ?? '100',
          source: block.attrs?.source || undefined,
        }
      if (block.type === 'widgetImage')
        return {
          type: 'image' as const,
          id,
          src: block.attrs?.src ?? '',
          alt: block.attrs?.alt ?? '',
          title: block.attrs?.title || undefined,
          pageUrl: block.attrs?.pageUrl || undefined,
          creator: block.attrs?.creator || undefined,
          creatorUrl: block.attrs?.creatorUrl || undefined,
          license: block.attrs?.license || undefined,
          licenseUrl: block.attrs?.licenseUrl || undefined,
        }
      if (block.type === 'widgetCounter')
        return {
          type: 'counter' as const,
          id,
          label: block.attrs?.label ?? 'Clouds spotted',
          count: Number(block.attrs?.count) || 0,
          caption: block.attrs?.caption ?? 'Keep looking up',
        }
      if (block.type === 'widgetCountdown')
        return {
          type: 'countdown' as const,
          id,
          label: block.attrs?.label ?? 'Days until Friday',
          target: 'friday' as const,
        }
      if (block.type === 'widgetLifeAdaptation')
        return {
          type: 'lifeAdaptation' as const,
          id,
          when: block.attrs?.when ?? 'lemons',
          wisdom: block.attrs?.wisdom ?? 'make lemonade',
          response: block.attrs?.response ?? 'sell it as a subscription',
          result: block.attrs?.result ?? '',
        }
      if (block.type === 'widgetPick')
        return {
          type: 'pick' as const,
          id,
          label: block.attrs?.label ?? '',
          result: block.attrs?.result ?? '',
          options: block.attrs?.options ?? [],
        }
      if (block.type === 'widgetStocks')
        return {
          type: 'stocks' as const,
          id,
          label: block.attrs?.label ?? '',
          names: block.attrs?.names ?? [],
        }
      return inlineLines(block.content).map((parts, line) => ({
        type: 'text' as const,
        id: line ? `${id}-${line}` : id,
        parts,
      }))
    }),
  }
}
