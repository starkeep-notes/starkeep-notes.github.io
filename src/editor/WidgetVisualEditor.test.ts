import { getSchema } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { describe, expect, it } from 'vitest'
import { FlatListItem } from './flatListItem'
import { documentToTiptap, tiptapToDocument } from './widgetDocumentAdapter'
import { parseWidgetDocument, serializeWidgetDocument } from '../document/widgetDocument'

describe('Tiptap widget document adapter', () => {
  it('represents template tokens as inline atomic nodes and round-trips syntax', () => {
    const document = parseWidgetDocument('Hello {{ notes.total }}\nToday')
    const json = documentToTiptap(document)
    expect(json.content?.[0]?.content?.[1]).toMatchObject({
      type: 'widgetToken',
      attrs: { key: 'notes.total', source: '{{ notes.total }}' },
    })
    expect(
      serializeWidgetDocument(
        tiptapToDocument(
          json as {
            content: Array<{
              type: string
              content: Array<{ type: string; text?: string; attrs?: { key?: string; source?: string } }>
            }>
          },
        ),
      ),
    ).toBe('Hello {{ notes.total }}\nToday')
  })

  it('omits empty text nodes while preserving empty paragraphs', () => {
    const json = documentToTiptap(parseWidgetDocument(''))
    expect(json.content).toEqual([{ type: 'paragraph', content: [] }])
  })

  it('preserves inline formatting marks through the editor adapter', () => {
    const document = parseWidgetDocument('**Bold *and italic*** <u>underlined</u> ~~removed~~')
    const json = documentToTiptap(document)
    expect(json.content?.[0]?.content?.[0]).toMatchObject({
      type: 'text',
      text: 'Bold ',
      marks: [{ type: 'bold' }],
    })
    expect(serializeWidgetDocument(tiptapToDocument(json as never))).toBe(
      '**Bold *and italic*** <u>underlined</u> ~~removed~~',
    )
  })

  it('preserves ordered and unordered lists through the editor adapter', () => {
    const source = '- first\n- **second**\n1. numbered\n2. next'
    const json = documentToTiptap(parseWidgetDocument(source))
    expect(json.content?.map((block) => block.type)).toEqual(['bulletList', 'orderedList'])
    expect(serializeWidgetDocument(tiptapToDocument(json as never))).toBe(source)
  })

  const text = (value: string) => ({ type: 'text', text: value })
  const paragraph = (value: string) => ({ type: 'paragraph', content: [text(value)] })
  const nestedList = {
    type: 'bulletList',
    content: [
      {
        type: 'listItem',
        content: [
          paragraph('parent'),
          { type: 'orderedList', content: [{ type: 'listItem', content: [paragraph('child')] }] },
        ],
      },
      { type: 'listItem', content: [paragraph('sibling')] },
    ],
  }

  it('keeps the text of nested list items', () => {
    expect(serializeWidgetDocument(tiptapToDocument({ content: [nestedList] }))).toBe(
      '- parent\n- child\n- sibling',
    )
  })

  it('does not let the editor hold nested lists it cannot save', () => {
    const schema = getSchema([StarterKit.configure({ listItem: false }), FlatListItem])
    expect(() => schema.nodeFromJSON({ type: 'doc', content: [nestedList] }).check()).toThrow()
    const flat = documentToTiptap(parseWidgetDocument('- one\n- two'))
    expect(() => schema.nodeFromJSON(flat).check()).not.toThrow()
  })

  it('keeps hard breaks as separate lines', () => {
    const lines = [text('one'), { type: 'hardBreak' }, text('two')]
    const content = [
      { type: 'heading', attrs: { level: 2 }, content: lines },
      { type: 'paragraph', content: lines },
      {
        type: 'bulletList',
        content: [{ type: 'listItem', content: [{ type: 'paragraph', content: lines }] }],
      },
    ]
    expect(serializeWidgetDocument(tiptapToDocument({ content }))).toBe('## one\ntwo\none\ntwo\n- one\n- two')
  })

  it('maps interactive novelty block configuration and persisted state to Tiptap', () => {
    const syntax =
      '[counter: "Clouds spotted" | 8 | "Keep looking up"]\n[countdown: "Days until Friday" | friday]\n[life-adaptation: {"when":"lemons","wisdom":"make lemonade","response":"sell it","result":"Saved result"}]'
    const document = parseWidgetDocument(syntax)
    const json = documentToTiptap(document)
    expect(json.content?.map((block) => block.type)).toEqual([
      'widgetCounter',
      'widgetCountdown',
      'widgetLifeAdaptation',
    ])
    expect(json.content?.[0]).toMatchObject({
      attrs: { label: 'Clouds spotted', count: 8, caption: 'Keep looking up' },
    })
    expect(serializeWidgetDocument(tiptapToDocument(json as never))).toBe(syntax)
  })

  it('keeps pick and stocks blocks, with their lists and last result', () => {
    const syntax =
      '[pick: "Dinner" | "Rice" | "Noodles" | "Rice"]\n[stocks: "Mood market" | "Curiosity" | "Snack supply"]'
    const json = documentToTiptap(parseWidgetDocument(syntax))
    expect(json.content).toMatchObject([
      { type: 'widgetPick', attrs: { label: 'Dinner', result: 'Rice', options: ['Noodles', 'Rice'] } },
      { type: 'widgetStocks', attrs: { label: 'Mood market', names: ['Curiosity', 'Snack supply'] } },
    ])
    expect(serializeWidgetDocument(tiptapToDocument(json as never))).toBe(syntax)
  })

  it('round-trips locally stored widget image blocks and attribution', () => {
    const imageSource = 'data:image/webp;base64,AAAA'
    const syntax = `![Cat](${imageSource} "${encodeURIComponent(JSON.stringify({ creator: 'Photographer', license: 'CC BY 4.0', pageUrl: 'https://example.com/photo' }))}")`
    const json = documentToTiptap(parseWidgetDocument(syntax))
    expect(json.content?.[0]).toMatchObject({
      type: 'widgetImage',
      attrs: { src: imageSource, alt: 'Cat', creator: 'Photographer', license: 'CC BY 4.0' },
    })
    expect(parseWidgetDocument(serializeWidgetDocument(tiptapToDocument(json as never)))).toEqual(
      parseWidgetDocument(syntax),
    )
  })
})
