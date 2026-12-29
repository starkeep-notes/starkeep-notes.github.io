import { describe, expect, it } from 'vitest'
import { parseWidgetDocument } from '../document/widgetDocument'
import { BACKUP_FORMAT, BACKUP_VERSION, mergeTemplates, validateBackupPayload } from './portability'

const backup = (version: number, noteLayout: Record<string, string> = {}) => ({
  format: BACKUP_FORMAT,
  version,
  exportedAt: '2026-10-27T00:00:00.000Z',
  notes: [
    {
      id: 'note-1',
      title: 'A note',
      content: { type: 'document', blocks: [] },
      createdAt: 1,
      updatedAt: 1,
      ...noteLayout,
    },
  ],
  collections: [],
  webReferences: [],
  boards: [],
  boardGroups: [],
})

describe('backup layout compatibility', () => {
  it('accepts existing version 6 backups', () => {
    expect(validateBackupPayload(backup(6)).version).toBe(6)
  })

  it('accepts and retains finer note and widget size steps in the current format', () => {
    const payload = validateBackupPayload(
      backup(BACKUP_VERSION, {
        boardSize: 'step-8',
        boardHeight: 'step-5',
        widgetSize: 'step-8',
        widgetHeight: 'step-4',
      }),
    )
    expect(payload.notes[0]).toMatchObject({
      boardSize: 'step-8',
      boardHeight: 'step-5',
      widgetSize: 'step-8',
      widgetHeight: 'step-4',
    })
  })

  it('preserves novelty widget config and interactive state through backup validation', () => {
    const content = {
      type: 'document',
      blocks: [
        { type: 'counter', id: 'counter-1', label: 'Clouds spotted', count: 5, caption: 'Look up' },
        { type: 'countdown', id: 'countdown-1', label: 'Days until Friday', target: 'friday' },
        {
          type: 'lifeAdaptation',
          id: 'adaptation-1',
          when: 'lemons',
          wisdom: 'make lemonade',
          response: 'sell it',
          result: 'Saved locally',
        },
      ],
    }
    const payload = backup(BACKUP_VERSION)
    Object.assign(payload.notes[0], { content })
    expect(validateBackupPayload(payload).notes[0].content).toEqual(content)
    const invalidBlocks = payload.notes[0].content.blocks as unknown[]
    invalidBlocks[0] = { type: 'counter', id: 'counter-1', label: 'Clouds', count: -1, caption: 'Invalid' }
    expect(() => validateBackupPayload(payload)).toThrow('invalid counter block')
  })

  it('accepts every block the editor can produce', () => {
    const source =
      '# Title\n**Bold** {{notes.total}} [link](https://example.com)\n\n- one\n- two\n[metric: A | 1]\n[progress: B | 1 | 2]\n[pick: "C" | "x" | "x" | "y"]\n[stocks: "D" | "z"]\n![Cat](data:image/webp;base64,AAAA)'
    const payload = backup(BACKUP_VERSION)
    Object.assign(payload.notes[0], { content: parseWidgetDocument(source) })
    // Backups are stored as JSON, so check the shape that survives serialization.
    expect(() => validateBackupPayload(JSON.parse(JSON.stringify(payload)))).not.toThrow()
  })

  it.each([
    [null, 'invalid unknown block'],
    [{ type: 'text', id: 'a' }, 'invalid text block'],
    [{ type: 'text', id: 'a', parts: [{ type: 'text' }] }, 'invalid text block'],
    [{ type: 'heading', id: 'a', level: 9, parts: [] }, 'invalid heading block'],
    [{ type: 'list', id: 'a', items: [null] }, 'invalid list block'],
    [{ type: 'pick', id: 'a', label: 'A', result: '', options: [1] }, 'invalid pick block'],
    [{ type: 'pick', id: 'a', label: 'A', result: '', options: Array(31).fill('x') }, 'invalid pick block'],
    [{ type: 'stocks', id: 'a', label: 'A' }, 'invalid stocks block'],
    [{ type: 'mystery', id: 'a' }, 'invalid mystery block'],
  ])('rejects a block that cannot be rendered: %j', (block, message) => {
    const payload = backup(BACKUP_VERSION)
    Object.assign(payload.notes[0], { content: { type: 'document', blocks: [block] } })
    expect(() => validateBackupPayload(payload)).toThrow(message)
  })

  it('rejects finer size values outside each field range', () => {
    expect(() => validateBackupPayload(backup(BACKUP_VERSION, { boardSize: 'step-9' }))).toThrow(
      'invalid board note width',
    )
    expect(() => validateBackupPayload(backup(BACKUP_VERSION, { widgetHeight: 'step-6' }))).toThrow(
      'invalid widget height',
    )
  })
})

describe('widget templates in backups', () => {
  const template = {
    id: 'template-1',
    name: 'Mine',
    category: 'Custom',
    description: '',
    template: 'Hello',
    accent: 'cream' as const,
  }

  it('validates templates and accepts backups without them', () => {
    const withTemplates = { ...backup(BACKUP_VERSION), widgetTemplates: [template] }
    expect(validateBackupPayload(withTemplates).widgetTemplates).toEqual([template])
    expect(validateBackupPayload(backup(BACKUP_VERSION))).not.toHaveProperty('widgetTemplates')
    expect(() => validateBackupPayload({ ...withTemplates, widgetTemplates: [{ id: 'x' }] })).toThrow(
      'invalid widget template',
    )
  })

  it('keeps both versions when a merged template clashes with a local one', () => {
    expect(mergeTemplates([template], [template])).toEqual([template])
    const merged = mergeTemplates([template], [{ ...template, template: 'Different' }])
    expect(merged.map((item) => item.template)).toEqual(['Hello', 'Different'])
    expect(new Set(merged.map((item) => item.id)).size).toBe(2)
  })
})
