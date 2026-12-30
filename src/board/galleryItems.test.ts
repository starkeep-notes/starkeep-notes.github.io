import { describe, expect, it } from 'vitest'
import { galleryItems, previewDocument, surpriseItem } from './galleryItems'
import { parseWidgetDocument } from '../document/widgetDocument'
import { widgetPresets } from '../document/widgetTemplates'
import { validateWidgetSyntax } from '../editor/widgetSyntax'

const names = (items: { name: string }[]) => items.map((item) => item.name)
const template = (id: string, more: object = {}) => ({
  id,
  name: id,
  category: 'Custom',
  description: 'Mine.',
  template: `Text of ${id}`,
  accent: 'green',
  ...more,
})
const { fun, everyday } = galleryItems([], [])
const preview = (name: string) => previewDocument([...fun, ...everyday].find((item) => item.name === name)!)

describe('gallery items', () => {
  it('lists the built-in widgets in the designed order, without Custom text', () => {
    expect(names(fun)).toEqual([
      'Fortune cookie',
      'Decision maker',
      'Mood market',
      'Excuse generator',
      'AI-free life coach',
      'Side-project incubator',
      'Clouds spotted',
      'Days until Friday',
      'Life Adaptation Engine',
    ])
    expect(names(everyday)).toEqual(['Daily quote', 'Welcome message', 'Daily goal'])
    expect(fun.length + everyday.length).toBe(widgetPresets.length - 1)
  })

  it('offers only content that parses, validates and has no result yet', () => {
    for (const item of [...fun, ...everyday]) {
      expect(validateWidgetSyntax(item.template)).toEqual([])
      const { blocks } = parseWidgetDocument(item.template)
      expect(blocks.length).toBeGreaterThan(0)
      expect(JSON.stringify(blocks)).not.toMatch(/\[(pick|stocks|counter|countdown|life-adaptation):/)
      for (const block of blocks) if ('result' in block) expect(block.result).toBe('')
    }
  })

  it('lists saved templates newest first and leaves out hidden ones', () => {
    const saved = [
      template('old', { updatedAt: 1 }),
      template('hidden', { updatedAt: 9 }),
      template('new', { updatedAt: 5 }),
    ]
    expect(names(galleryItems(saved, ['hidden']).saved)).toEqual(['new', 'old'])
    expect(galleryItems([], []).saved).toEqual([])
  })

  it('keeps saved templates that share an id or name with a preset or each other', () => {
    const saved = [
      template('quote', { name: 'My quote' }),
      template('a', { name: 'Daily quote' }),
      template('a', { name: 'Twin' }),
    ]
    const items = galleryItems(saved, [])
    expect(names(items.saved).sort()).toEqual(['Daily quote', 'My quote', 'Twin'])
    expect(names(items.everyday)).toContain('Daily quote')
    const keys = [...items.everyday, ...items.saved].map((item) => item.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('tolerates malformed saved data and keeps whatever can still be added', () => {
    for (const saved of [null, 'text', {}, 7]) expect(galleryItems(saved, []).saved).toEqual([])
    expect(
      galleryItems([null, 3, {}, { template: 5 }, { template: 'Keep me', accent: 'pink' }], []).saved,
    ).toEqual([
      {
        key: 'saved-4',
        name: 'Untitled template',
        description: 'Saved reusable widget template.',
        template: 'Keep me',
        accent: 'cream',
      },
    ])
  })
})

describe('surprise me', () => {
  it('can pick every fun widget, from the first to the last', () => {
    const picks = fun.map((_, index) => surpriseItem(fun, () => (index + 0.5) / fun.length))
    expect(picks).toEqual(fun)
    expect(surpriseItem(fun, () => 0)).toBe(fun[0])
    expect(surpriseItem(fun, () => 0.9999999)).toBe(fun.at(-1))
  })

  it('gives nothing when there is nothing to pick', () => {
    expect(surpriseItem([])).toBeUndefined()
  })
})

describe('gallery previews', () => {
  it('shows a sample result, and the label only when it says something new', () => {
    expect(preview('Fortune cookie').blocks).toMatchObject([
      { label: '', result: 'The tab you closed was the one you needed.' },
    ])
    expect(preview('Decision maker').blocks).toMatchObject([
      { label: 'What’s for dinner?', result: 'Noodles' },
    ])
    expect(preview('Life Adaptation Engine').blocks).toMatchObject([
      { result: expect.stringMatching(/lemons.*make lemonade.*sell it as a subscription/) },
    ])
    for (const item of fun)
      for (const block of previewDocument(item).blocks)
        if (block.type === 'pick') expect(block.options).toContain(block.result)
  })

  it('drops a heading that repeats the name, but keeps other headings', () => {
    expect(preview('Daily goal').blocks.map((block) => block.type)).toEqual(['text', 'text'])
    expect(preview('Welcome message').blocks[0].type).toBe('heading')
  })

  it('keeps a result the user saved and leaves the template itself alone', () => {
    const item = { name: 'Lunch', template: '[pick: "Lunch" | "Soup" | "Rice" | "Soup"]' }
    expect(previewDocument(item).blocks).toMatchObject([{ label: '', result: 'Soup' }])
    expect(item.template).toContain('"Lunch" | "Soup"')
  })
})
