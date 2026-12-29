import { describe, expect, it } from 'vitest'
import {
  insertTokenAfterBlock,
  mergeWidgetBlocks,
  parseInlineParts,
  parseWidgetDocument,
  serializeInlineParts,
  serializeWidgetDocument,
  splitTextBlock,
  updateTextPart,
} from './widgetDocument'

describe('structured widget documents', () => {
  it('round-trips text, tokens, and blocks to template syntax', () => {
    const source = 'Hello {{ notes.total }}\nToday: {{date.today}}'
    expect(serializeWidgetDocument(parseWidgetDocument(source))).toBe(source)
  })

  it('keeps token parts separate from surrounding text', () => {
    expect(parseInlineParts('A {{x}} B')).toEqual([
      { type: 'text', text: 'A ' },
      { type: 'token', key: 'x', source: '{{x}}' },
      { type: 'text', text: ' B' },
    ])
  })

  it('round-trips inline formatting syntax and dynamic tokens', () => {
    const source =
      '**Bold *and italic***, ~~removed~~, <u>underlined</u>, [link](https://example.com), and **{{notes.total}}**'
    const document = parseWidgetDocument(source)
    expect(serializeWidgetDocument(document)).toBe(source)
    expect(document.blocks[0]).toMatchObject({
      type: 'text',
      parts: expect.arrayContaining([
        { type: 'text', text: 'Bold ', marks: [{ type: 'bold' }] },
        { type: 'text', text: 'and italic', marks: [{ type: 'bold' }, { type: 'italic' }] },
        { type: 'text', text: 'removed', marks: [{ type: 'strike' }] },
        { type: 'text', text: 'underlined', marks: [{ type: 'underline' }] },
        { type: 'text', text: 'link', marks: [{ type: 'link', href: 'https://example.com' }] },
        { type: 'token', key: 'notes.total', source: '{{notes.total}}', marks: [{ type: 'bold' }] },
      ]),
    })
  })

  it.each([
    'snake_case_name',
    '__init__',
    'an *asterisk* and _underscore_',
    '2 * 3 * 4',
    'C++ and D++',
    'a `tick` b `tick`',
    '~~not struck~~',
    '<u>not underlined</u>',
    'C:\\*\\_temp_',
    'trailing \\',
  ])('keeps literal text unformatted: %s', (text) => {
    const syntax = serializeInlineParts([{ type: 'text', text }])
    expect(parseInlineParts(syntax)).toEqual([{ type: 'text', text }])
  })

  it('escapes literal markup only when it would otherwise be formatted', () => {
    expect(serializeInlineParts([{ type: 'text', text: 'snake_case_name costs 2 * 3' }])).toBe(
      'snake_case_name costs 2 * 3',
    )
    expect(serializeInlineParts([{ type: 'text', text: '*literal*' }])).toBe('\\*literal\\*')
  })

  it('keeps bold text nested inside italic text', () => {
    const italic = { type: 'italic' as const }
    const bold = { type: 'bold' as const }
    const parts = [
      { type: 'text' as const, text: 'a ', marks: [italic] },
      { type: 'text' as const, text: 'b', marks: [bold, italic] },
      { type: 'text' as const, text: ' c', marks: [italic] },
    ]
    expect(parseInlineParts(serializeInlineParts(parts))).toEqual(parts)
  })

  it('keeps links whose address contains parentheses', () => {
    const href = 'https://en.wikipedia.org/wiki/Star_(disambiguation)'
    const syntax = serializeInlineParts([{ type: 'text', text: 'Star', marks: [{ type: 'link', href }] }])
    expect(parseInlineParts(syntax)).toEqual([
      {
        type: 'text',
        text: 'Star',
        marks: [{ type: 'link', href: 'https://en.wikipedia.org/wiki/Star_%28disambiguation%29' }],
      },
    ])
  })

  it('splits and merges blocks without losing inline parts', () => {
    const document = parseWidgetDocument('Hello world')
    const split = splitTextBlock(document, 0, 0, 5)
    expect(serializeWidgetDocument(split)).toBe('Hello\n world')
    expect(serializeWidgetDocument(mergeWidgetBlocks(split, 0, 1))).toBe('Hello world')
  })

  it('round-trips headings, metrics, and progress blocks', () => {
    const source = '# Overview\n[metric: Notes | {{notes.total}}]\n[progress: Goal | 62 | 100]'
    const document = parseWidgetDocument(source)
    expect(document.blocks.map((block) => block.type)).toEqual(['heading', 'metric', 'progress'])
    expect(serializeWidgetDocument(document)).toBe(source)
  })

  it('round-trips novelty widget syntax and keeps malformed directives recoverable', () => {
    const source =
      '[counter: "Clouds | spotted" | 4 | "Since Monday"]\n[countdown: "Days until Friday" | friday]\n[life-adaptation: {"when":"lemons","wisdom":"make lemonade","response":"sell it as a subscription","result":"A plan"}]'
    const document = parseWidgetDocument(source)
    expect(document.blocks.map((block) => block.type)).toEqual(['counter', 'countdown', 'lifeAdaptation'])
    expect(serializeWidgetDocument(document)).toBe(source)
    expect(parseWidgetDocument('[life-adaptation: {broken]').blocks[0]?.type).toBe('text')
  })

  it('round-trips pick and stocks blocks, including quotes and separators in the text', () => {
    const source =
      '[pick: "What’s \\"dinner\\"?" | "Rice" | "Noodles | soup" | "Rice" | "C:\\\\pan"]\n[stocks: "Mood market" | "Curiosity" | "Snack supply"]'
    const document = parseWidgetDocument(source)
    expect(document.blocks).toEqual([
      {
        type: 'pick',
        id: 'pick-0',
        label: 'What’s "dinner"?',
        result: 'Rice',
        options: ['Noodles | soup', 'Rice', 'C:\\pan'],
      },
      { type: 'stocks', id: 'stocks-1', label: 'Mood market', names: ['Curiosity', 'Snack supply'] },
    ])
    expect(serializeWidgetDocument(document)).toBe(source)
  })

  it('keeps pick and stocks blocks whose lists were emptied, and drops blank lines', () => {
    for (const source of ['[pick: "Fortune" | ""]', '[stocks: "Market"]'])
      expect(serializeWidgetDocument(parseWidgetDocument(source))).toBe(source)
    expect(parseWidgetDocument('[pick: "A" | "" | "one" | " " | "two"]').blocks[0]).toMatchObject({
      options: ['one', 'two'],
    })
  })

  it.each([
    '[pick: "Only a name"]',
    '[pick: Fortune | "" | "a"]',
    '[pick: "Bad escape \\x" | "" | "a"]',
    `[pick: "Long" | ""${' | "line"'.repeat(31)}]`,
    '[stocks: "Market" | "1" | "2" | "3" | "4" | "5" | "6"]',
  ])('keeps a pick or stocks block it cannot read as text: %s', (source) => {
    const document = parseWidgetDocument(source)
    expect(document.blocks[0].type).toBe('text')
    expect(serializeWidgetDocument(document)).toBe(source)
  })

  it('ignores unknown life adaptation fields that could change the block', () => {
    const fields = { when: 'a', wisdom: 'b', response: 'c', result: '' }
    const source = `[life-adaptation: ${JSON.stringify({ ...fields, type: 'heading', id: 'x' })}]`
    expect(parseWidgetDocument(source).blocks).toEqual([
      { type: 'lifeAdaptation', id: 'life-adaptation-0', ...fields },
    ])
  })

  it('round-trips locally stored images with safe attribution metadata', () => {
    const dataUrl = 'data:image/webp;base64,AAAA'
    const metadata = encodeURIComponent(
      JSON.stringify({
        title: 'A cat',
        pageUrl: 'https://commons.wikimedia.org/wiki/File:Cat.jpg',
        creator: 'A creator',
        license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      }),
    )
    const source = `![${encodeURIComponent('A [cat]')}](${dataUrl} "${metadata}")`
    const document = parseWidgetDocument(source)
    expect(document.blocks).toEqual([
      {
        type: 'image',
        id: 'image-0',
        src: dataUrl,
        alt: 'A [cat]',
        title: 'A cat',
        pageUrl: 'https://commons.wikimedia.org/wiki/File:Cat.jpg',
        creator: 'A creator',
        license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      },
    ])
    expect(serializeWidgetDocument(document)).toBe(source)
  })

  it('rejects non-HTTP image attribution links', () => {
    const metadata = encodeURIComponent(
      JSON.stringify({ pageUrl: 'javascript:alert(1)', creatorUrl: 'data:text/html,unsafe' }),
    )
    const document = parseWidgetDocument(`![cat](data:image/webp;base64,AAAA "${metadata}")`)
    expect(document.blocks[0]).toMatchObject({ type: 'image', pageUrl: undefined, creatorUrl: undefined })
  })

  it('updates text and inserts a token in the selected block', () => {
    let document = parseWidgetDocument('Draft\nSecond')
    document = updateTextPart(document, 1, 0, 'Updated')
    document = insertTokenAfterBlock(document, 1, 'notes.total')
    expect(serializeWidgetDocument(document)).toBe('Draft\nUpdated\n{{notes.total}}')
  })
})
