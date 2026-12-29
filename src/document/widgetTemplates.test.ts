import { describe, expect, it } from 'vitest'
import { plainContent } from '../editor/editorDraft'
import { createTemplateValues, hasOwnContent, renderWidgetTemplate, widgetPresets } from './widgetTemplates'
import { parseWidgetDocument } from './widgetDocument'
import { validateWidgetSyntax } from '../editor/widgetSyntax'
import type { Note } from '../data/types'

const makeNote = (overrides: Partial<Note> = {}): Note => {
  const timestamp = Date.now()
  return {
    id: crypto.randomUUID(),
    title: 'Test note',
    content: plainContent('hello world'),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  }
}

describe('novelty widget presets', () => {
  it('provides counter, Friday, and form presets as safe document syntax', () => {
    const presets = widgetPresets.filter((preset) =>
      ['counter', 'friday-countdown', 'life-adaptation'].includes(preset.id),
    )
    expect(presets).toHaveLength(3)
    expect(presets.map((preset) => parseWidgetDocument(preset.template).blocks[0]?.type)).toEqual([
      'counter',
      'countdown',
      'lifeAdaptation',
    ])
  })

  it('provides pick and stocks presets that start unpicked and pass validation', () => {
    const blocks = widgetPresets
      .filter((preset) => /^\[(pick|stocks):/.test(preset.template))
      .flatMap((preset) => {
        expect(validateWidgetSyntax(preset.template)).toEqual([])
        return parseWidgetDocument(preset.template).blocks
      })
    expect(blocks.map((block) => block.type)).toEqual(['pick', 'pick', 'pick', 'pick', 'pick', 'stocks'])
    expect(blocks.every((block) => block.type !== 'pick' || block.result === '')).toBe(true)
  })
})

describe('replacing a widget with a template', () => {
  const cookie = widgetPresets.find((preset) => preset.id === 'fortune-cookie')!.template

  it('is safe for an empty widget or an unchanged template, even after picking', () => {
    expect(hasOwnContent(' \n', widgetPresets)).toBe(false)
    expect(hasOwnContent(cookie, widgetPresets)).toBe(false)
    expect(hasOwnContent(cookie.replace('| ""', '| "Something picked"') + '\n', widgetPresets)).toBe(false)
  })

  it('is safe for an untouched Welcome widget, with the old heading or the new one', () => {
    const welcome = widgetPresets.find((preset) => preset.id === 'welcome')!.template
    expect(welcome.split('\n')[0]).toBe('# {{date.greeting}}')
    const old = welcome.replace('# ', '# Hello, ')
    expect(hasOwnContent(welcome, widgetPresets)).toBe(false)
    expect(hasOwnContent(old, widgetPresets)).toBe(false)
    expect(hasOwnContent(`${old}\nMine`, widgetPresets)).toBe(true)
  })

  it('would lose edited lines, counts and extra text', () => {
    const counter = widgetPresets.find((preset) => preset.id === 'counter')!.template
    expect(hasOwnContent(cookie.replace('| ""', '| "" | "Pizza night"'), widgetPresets)).toBe(true)
    expect(hasOwnContent(counter.replace('| 0 |', '| 7 |'), widgetPresets)).toBe(true)
    expect(hasOwnContent(`${cookie}\nMy own line`, widgetPresets)).toBe(true)
  })
})

describe('widget template values', () => {
  it('calculates live note statistics and excludes deleted notes and widgets', () => {
    const now = Date.now()
    const notes = [
      makeNote({
        title: 'Latest',
        content: plainContent('one two three'),
        collectionId: 'ideas',
        createdAt: now,
        updatedAt: now,
      }),
      makeNote({
        title: 'Older',
        content: plainContent('four five'),
        collectionId: 'work',
        createdAt: now - 8 * 24 * 60 * 60 * 1000,
        updatedAt: now - 8 * 24 * 60 * 60 * 1000,
      }),
      makeNote({ isWidget: true, content: plainContent('widget words') }),
      makeNote({ deletedAt: now, content: plainContent('deleted words') }),
    ]

    const values = createTemplateValues(notes)

    expect(values['notes.total']).toBe('2')
    expect(values['notes.words']).toBe('5')
    expect(values['notes.collections']).toBe('2')
    expect(values['notes.widgets']).toBe('1')
    expect(values['notes.created_today']).toBe('1')
    expect(values['notes.updated_week']).toBe('1')
    expect(values['notes.latest_title']).toBe('Latest')
  })

  it('handles an empty notebook', () => {
    const values = createTemplateValues([])

    expect(values['notes.total']).toBe('0')
    expect(values['notes.words']).toBe('0')
    expect(values['notes.latest_title']).toBe('No notes yet')
    expect(values['notes.latest_date']).toBe('—')
  })
})

describe('renderWidgetTemplate', () => {
  it('replaces known variables and preserves unknown variables', () => {
    expect(renderWidgetTemplate('Count: {{ notes.total }} / {{notes.missing}}', { 'notes.total': '7' })).toBe(
      'Count: 7 / {{notes.missing}}',
    )
  })

  it('supports optional pipe labels while resolving the variable', () => {
    expect(renderWidgetTemplate('{{notes.total | number}} notes', { 'notes.total': '12' })).toBe('12 notes')
  })

  it('resolves note helper syntax used by the syntax editor', () => {
    expect(renderWidgetTemplate('Latest: {{ note("title") }}', { 'notes.latest_title': 'Trip ideas' })).toBe(
      'Latest: Trip ideas',
    )
  })
})
