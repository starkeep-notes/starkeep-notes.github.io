import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Note, NoteStyle } from './types'

type Row = { id: string }

const fake = vi.hoisted(() => {
  const table = () => {
    const rows = new Map<string, Row>()
    return {
      rows,
      toArray: async () => [...rows.values()],
      clear: async () => rows.clear(),
      bulkPut: async (items: Row[]) => {
        for (const item of items) rows.set(item.id, structuredClone(item))
      },
      update: async (id: string, patch: object) => {
        const row = rows.get(id)
        if (row) rows.set(id, { ...row, ...patch })
      },
    }
  }
  return {
    notes: table(),
    collections: table(),
    webReferences: table(),
    boards: table(),
    boardGroups: table(),
    transaction: async (...args: unknown[]) => (args.at(-1) as () => Promise<unknown>)(),
  }
})
vi.mock('./db', () => ({ database: fake }))

const { BACKUP_FORMAT, BACKUP_VERSION, exportBackup, importBackup } = await import('./portability')
const { notesRepository } = await import('./notesRepository')
const { noteStyle, PLAIN_STYLE } = await import('../board/noteStyle')

const airmail: NoteStyle = { paper: 'airmail', colour: 'sky', ink: 'navy', sticker: 'postmark' }
const note = (patch: object = {}) => ({
  id: 'note-1',
  title: 'A note',
  content: { type: 'document', blocks: [] },
  createdAt: 1,
  updatedAt: 1,
  ...patch,
})
const backup = (version: number, ...notes: object[]) => ({
  format: BACKUP_FORMAT,
  version,
  exportedAt: '2026-10-27T00:00:00.000Z',
  notes,
  collections: [],
})
const saved = () => [...fake.notes.rows.values()] as Note[]

beforeEach(() => {
  fake.notes.rows.clear()
  vi.stubGlobal('window', { dispatchEvent: () => true })
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
})
afterEach(() => vi.unstubAllGlobals())

describe('note styles in backups', () => {
  it('come back from an export', async () => {
    await fake.notes.bulkPut([note({ noteStyle: airmail })])
    const file = JSON.parse(JSON.stringify(await exportBackup()))
    fake.notes.rows.clear()
    await importBackup(file, 'replace')
    expect(saved()[0].noteStyle).toEqual(airmail)
  })

  it('stay with their own note when a merge finds the same id', async () => {
    await fake.notes.bulkPut([note({ noteStyle: PLAIN_STYLE })])
    await importBackup(backup(BACKUP_VERSION, note({ noteStyle: airmail })), 'merge')
    expect(saved().map((item) => item.noteStyle)).toEqual([PLAIN_STYLE, airmail])
    expect(new Set(saved().map((item) => item.id)).size).toBe(2)
  })

  it('may be missing, as in older backups', async () => {
    await importBackup(backup(1, note()), 'merge')
    expect(saved()[0]).not.toHaveProperty('noteStyle')
  })

  it.each([null, 'leaf', { paper: 'velvet', colour: 'mint' }])(
    'never block an import when damaged: %j',
    async (noteStyleValue) => {
      await importBackup(backup(BACKUP_VERSION, note({ noteStyle: noteStyleValue })), 'merge')
      expect(saved()[0].noteStyle).toEqual(noteStyleValue)
      expect(noteStyle(saved()[0]).paper).toBe('plain')
    },
  )
})

it('a style survives the trash', async () => {
  await fake.notes.bulkPut([note({ noteStyle: airmail })])
  await notesRepository.trash('note-1')
  expect(saved()[0]).toMatchObject({ noteStyle: airmail, deletedAt: expect.any(Number) })
  await notesRepository.restore('note-1')
  expect(saved()[0].noteStyle).toEqual(airmail)
  expect(saved()[0].deletedAt).toBeUndefined()
})
