import { database } from './db'
import type { Board, BoardGroup, Collection, Note, WebReference } from './types'
import { MAX_PICK_LINES, MAX_STOCKS } from '../document/widgetDocument'
import { loadSavedTemplates, storeTemplates, type WidgetTemplate } from '../document/widgetTemplates'

export const BACKUP_FORMAT = 'starkeep-notebook'
export const BACKUP_VERSION = 7

type BackupPayload = {
  format: typeof BACKUP_FORMAT
  version: 1 | 2 | 3 | 4 | 5 | 6 | typeof BACKUP_VERSION
  exportedAt: string
  notes: Note[]
  collections: Collection[]
  webReferences: WebReference[]
  boards: Board[]
  boardGroups: BoardGroup[]
  /** Missing from backups made before templates were included. */
  widgetTemplates?: WidgetTemplate[]
}

export type ImportMode = 'merge' | 'replace'
export type ImportSummary = {
  notes: number
  collections: number
  webReferences: number
  boards: number
  boardGroups: number
  widgetTemplates: number
  mode: ImportMode
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
const isId = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const isTimestamp = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
const isOptionalTimestamp = (value: unknown): value is number | undefined =>
  value === undefined || isTimestamp(value)
const isOptionalBoolean = (value: unknown): value is boolean | undefined =>
  value === undefined || typeof value === 'boolean'
const isOptionalWidgetStyle = (value: unknown) =>
  value === undefined ||
  value === 'cream' ||
  value === 'yellow' ||
  value === 'blue' ||
  value === 'green' ||
  value === 'ink'
const isFineSizeStep = (value: unknown, maximum: number) =>
  typeof value === 'string' && /^step-[1-9]$/.test(value) && Number(value.slice(5)) <= maximum
const isOptionalWidgetSize = (value: unknown) =>
  value === undefined ||
  value === 'small' ||
  value === 'medium' ||
  value === 'large' ||
  value === 'wide' ||
  isFineSizeStep(value, 8)
const isOptionalBoardSize = (value: unknown) =>
  value === undefined ||
  value === 'tiny' ||
  value === 'small' ||
  value === 'medium' ||
  value === 'large' ||
  isFineSizeStep(value, 8)
const isOptionalVerticalSize = (value: unknown) =>
  value === undefined ||
  value === 'short' ||
  value === 'medium' ||
  value === 'tall' ||
  isFineSizeStep(value, 5)
const isOptionalWidgetOrder = (value: unknown) =>
  value === undefined || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

const hasStrings = (value: Record<string, unknown>, keys: string[]) =>
  keys.every((key) => typeof value[key] === 'string')
const hasOptionalStrings = (value: Record<string, unknown>, keys: string[]) =>
  keys.every((key) => value[key] === undefined || typeof value[key] === 'string')
const isTemplate = (value: unknown) =>
  isRecord(value) &&
  isId(value.id) &&
  hasStrings(value, ['name', 'category', 'description', 'template']) &&
  value.accent !== undefined &&
  isOptionalWidgetStyle(value.accent)
const isMark = (value: unknown) =>
  isRecord(value) && hasStrings(value, ['type']) && hasOptionalStrings(value, ['href'])
const isInlinePart = (value: unknown) =>
  isRecord(value) &&
  (value.type === 'text'
    ? hasStrings(value, ['text'])
    : value.type === 'token' && hasStrings(value, ['key']) && hasOptionalStrings(value, ['source'])) &&
  (value.marks === undefined || (Array.isArray(value.marks) && value.marks.every(isMark)))
const isInlineParts = (value: unknown) => Array.isArray(value) && value.every(isInlinePart)

const isStringList = (value: unknown, maximum: number) =>
  Array.isArray(value) && value.length <= maximum && value.every((item) => typeof item === 'string')

/** Accept only blocks the preview and editor can render; anything else would crash the notebook. */
function isValidBlock(block: unknown): boolean {
  if (!isRecord(block)) return false
  switch (block.type) {
    case 'text':
      return isInlineParts(block.parts)
    case 'heading':
      return [1, 2, 3].includes(block.level as number) && isInlineParts(block.parts)
    case 'list':
      return Array.isArray(block.items) && block.items.every(isInlineParts)
    case 'metric':
      return hasStrings(block, ['label', 'value']) && hasOptionalStrings(block, ['source'])
    case 'progress':
      return hasStrings(block, ['label', 'value', 'maximum']) && hasOptionalStrings(block, ['source'])
    case 'image':
      return (
        hasStrings(block, ['src', 'alt']) &&
        hasOptionalStrings(block, ['title', 'pageUrl', 'creator', 'creatorUrl', 'license', 'licenseUrl'])
      )
    case 'counter':
      return (
        isId(block.id) &&
        hasStrings(block, ['label', 'caption']) &&
        Number.isSafeInteger(block.count) &&
        (block.count as number) >= 0
      )
    case 'countdown':
      return isId(block.id) && hasStrings(block, ['label']) && block.target === 'friday'
    case 'lifeAdaptation':
      return isId(block.id) && hasStrings(block, ['when', 'wisdom', 'response', 'result'])
    case 'pick':
      return (
        isId(block.id) &&
        hasStrings(block, ['label', 'result']) &&
        isStringList(block.options, MAX_PICK_LINES)
      )
    case 'stocks':
      return isId(block.id) && hasStrings(block, ['label']) && isStringList(block.names, MAX_STOCKS)
    default:
      return false
  }
}

export function validateBackupPayload(value: unknown): BackupPayload {
  assert(isRecord(value), 'The backup must contain a JSON object.')
  assert(value.format === BACKUP_FORMAT, 'This file is not a Starkeep backup.')
  assert(
    value.version === 1 ||
      value.version === 2 ||
      value.version === 3 ||
      value.version === 4 ||
      value.version === 5 ||
      value.version === 6 ||
      value.version === BACKUP_VERSION,
    `Unsupported backup version: ${String(value.version)}.`,
  )
  assert(typeof value.exportedAt === 'string', 'The backup is missing its export date.')
  assert(
    Array.isArray(value.notes) && Array.isArray(value.collections),
    'The backup must contain notes and collections arrays.',
  )
  assert(
    value.webReferences === undefined || Array.isArray(value.webReferences),
    'Web references must be an array.',
  )
  assert(value.boards === undefined || Array.isArray(value.boards), 'Boards must be an array.')
  assert(
    value.boardGroups === undefined || Array.isArray(value.boardGroups),
    'Board groups must be an array.',
  )
  assert(
    value.widgetTemplates === undefined ||
      (Array.isArray(value.widgetTemplates) && value.widgetTemplates.every(isTemplate)),
    'The backup contains an invalid widget template.',
  )
  const collections = value.collections as unknown[]
  const notes = value.notes as unknown[]
  const webReferences = (value.webReferences ?? []) as unknown[]
  const boards = (value.boards ?? []) as unknown[]
  const boardGroups = (value.boardGroups ?? []) as unknown[]
  const collectionIds = new Set<string>()
  const noteIds = new Set<string>()
  const referenceIds = new Set<string>()
  const boardIds = new Set<string>()
  const boardGroupIds = new Set<string>()
  collections.forEach((item, index) => {
    assert(
      isRecord(item) && isId(item.id) && typeof item.name === 'string' && item.name.trim(),
      `Collection ${index + 1} is invalid.`,
    )
    assert(
      isTimestamp(item.createdAt) && isTimestamp(item.updatedAt),
      `Collection ${index + 1} has invalid timestamps.`,
    )
    assert(
      item.parentId === undefined || isId(item.parentId),
      `Collection ${index + 1} has an invalid parent.`,
    )
    assert(!collectionIds.has(item.id), `Duplicate collection ID: ${item.id}.`)
    collectionIds.add(item.id)
  })
  boards.forEach((item, index) => {
    assert(
      isRecord(item) && isId(item.id) && typeof item.name === 'string' && item.name.trim(),
      `Board ${index + 1} is invalid.`,
    )
    assert(
      isTimestamp(item.createdAt) && isTimestamp(item.updatedAt),
      `Board ${index + 1} has invalid timestamps.`,
    )
    assert(!boardIds.has(item.id), `Duplicate board ID: ${item.id}.`)
    boardIds.add(item.id)
  })
  boardGroups.forEach((item, index) => {
    assert(
      isRecord(item) &&
        isId(item.id) &&
        isId(item.boardId) &&
        typeof item.name === 'string' &&
        item.name.trim(),
      `Board group ${index + 1} is invalid.`,
    )
    assert(
      isOptionalWidgetOrder(item.order) &&
        [1, 2, 3, 4].includes(item.columnSpan as number) &&
        ['compact', 'normal', 'tall'].includes(item.verticalSize as string) &&
        typeof item.collapsed === 'boolean',
      `Board group ${index + 1} has invalid layout.`,
    )
    assert(!boardGroupIds.has(item.id), `Duplicate board group ID: ${item.id}.`)
    boardGroupIds.add(item.id)
  })
  notes.forEach((item, index) => {
    assert(isRecord(item) && isId(item.id) && typeof item.title === 'string', `Note ${index + 1} is invalid.`)
    assert(
      isRecord(item.content) && item.content.type === 'document' && Array.isArray(item.content.blocks),
      `Note ${index + 1} has invalid document content.`,
    )
    const contentBlocks = item.content.blocks as unknown[]
    contentBlocks.forEach((block, blockIndex) => {
      const blockType = isRecord(block) ? String(block.type) : 'unknown'
      assert(isValidBlock(block), `Note ${index + 1} has an invalid ${blockType} block ${blockIndex + 1}.`)
    })
    assert(
      isTimestamp(item.createdAt) && isTimestamp(item.updatedAt) && isOptionalTimestamp(item.deletedAt),
      `Note ${index + 1} has invalid timestamps.`,
    )
    assert(
      item.collectionId === undefined || isId(item.collectionId),
      `Note ${index + 1} has an invalid collection.`,
    )
    assert(item.boardId === undefined || isId(item.boardId), `Note ${index + 1} has an invalid board.`)
    assert(
      item.isWidget === undefined || typeof item.isWidget === 'boolean',
      `Note ${index + 1} has an invalid widget flag.`,
    )
    assert(isOptionalWidgetStyle(item.widgetStyle), `Note ${index + 1} has an invalid widget style.`)
    assert(
      isOptionalBoolean(item.widgetPinned) && isOptionalBoolean(item.widgetHidden),
      `Note ${index + 1} has invalid widget visibility settings.`,
    )
    // `noteStyle` is not checked: the board reads anything it does not know as plain, so it cannot do harm.
    assert(isOptionalWidgetOrder(item.widgetOrder), `Note ${index + 1} has an invalid widget order.`)
    assert(isOptionalWidgetSize(item.widgetSize), `Note ${index + 1} has an invalid widget width.`)
    assert(isOptionalBoardSize(item.boardSize), `Note ${index + 1} has an invalid board note width.`)
    assert(isOptionalVerticalSize(item.boardHeight), `Note ${index + 1} has an invalid board note height.`)
    assert(
      item.widgetBoardId === undefined || isId(item.widgetBoardId),
      `Note ${index + 1} has an invalid board.`,
    )
    assert(isOptionalVerticalSize(item.widgetHeight), `Note ${index + 1} has an invalid widget height.`)
    assert(
      item.widgetGroup === undefined || (typeof item.widgetGroup === 'string' && item.widgetGroup.trim()),
      `Note ${index + 1} has an invalid widget group.`,
    )
    assert(!noteIds.has(item.id), `Duplicate note ID: ${item.id}.`)
    noteIds.add(item.id)
  })
  webReferences.forEach((item, index) => {
    assert(
      isRecord(item) && isId(item.id) && isId(item.noteId) && typeof item.url === 'string',
      `Web reference ${index + 1} is invalid.`,
    )
    assert(/^https?:\/\//i.test(item.url), `Web reference ${index + 1} must use an HTTP or HTTPS URL.`)
    assert(
      item.title === undefined || typeof item.title === 'string',
      `Web reference ${index + 1} has an invalid title.`,
    )
    assert(
      item.selectedText === undefined || typeof item.selectedText === 'string',
      `Web reference ${index + 1} has invalid selected text.`,
    )
    assert(!referenceIds.has(item.id), `Duplicate web reference ID: ${item.id}.`)
    referenceIds.add(item.id)
  })
  collections.forEach((raw) => {
    const item = raw as Record<string, unknown>
    assert(
      item.parentId === undefined || collectionIds.has(item.parentId as string),
      `Collection ${item.id as string} refers to a missing parent.`,
    )
  })
  boardGroups.forEach((raw) => {
    const item = raw as Record<string, unknown>
    assert(
      boardIds.has(item.boardId as string),
      `Board group ${item.id as string} refers to a missing board.`,
    )
  })
  notes.forEach((raw) => {
    const item = raw as Record<string, unknown>
    assert(
      item.collectionId === undefined || collectionIds.has(item.collectionId as string),
      `Note ${item.id as string} refers to a missing collection.`,
    )
    assert(
      item.boardId === undefined || boardIds.has(item.boardId as string),
      `Note ${item.id as string} refers to a missing board.`,
    )
    assert(
      item.widgetBoardId === undefined || boardIds.has(item.widgetBoardId as string),
      `Note ${item.id as string} refers to a missing board.`,
    )
    assert(
      item.groupId === undefined || boardGroupIds.has(item.groupId as string),
      `Note ${item.id as string} refers to a missing board group.`,
    )
  })
  webReferences.forEach((raw) => {
    const item = raw as Record<string, unknown>
    assert(noteIds.has(item.noteId as string), `Web reference ${item.id as string} refers to a missing note.`)
  })
  return {
    format: BACKUP_FORMAT,
    version: value.version as 1 | 2 | 3 | 4 | 5 | 6 | typeof BACKUP_VERSION,
    exportedAt: value.exportedAt,
    notes: notes as BackupPayload['notes'],
    collections: collections as Collection[],
    webReferences: webReferences as WebReference[],
    boards: boards as Board[],
    boardGroups: boardGroups as BoardGroup[],
    ...(value.widgetTemplates ? { widgetTemplates: value.widgetTemplates as WidgetTemplate[] } : {}),
  }
}

export async function exportBackup(): Promise<BackupPayload> {
  const [notes, collections, webReferences, boards, boardGroups] = await Promise.all([
    database.notes.toArray(),
    database.collections.toArray(),
    database.webReferences.toArray(),
    database.boards.toArray(),
    database.boardGroups.toArray(),
  ])
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    notes,
    collections,
    webReferences,
    boards,
    boardGroups,
    widgetTemplates: loadSavedTemplates(),
  }
}

/** Add imported templates without overwriting a different local template that shares an ID. */
export function mergeTemplates(current: WidgetTemplate[], imported: WidgetTemplate[]): WidgetTemplate[] {
  const merged = [...current]
  for (const template of imported) {
    const existing = merged.find((item) => item.id === template.id)
    if (!existing) merged.push(template)
    else if (existing.template !== template.template || existing.name !== template.name)
      merged.push({ ...template, id: crypto.randomUUID() })
  }
  return merged
}

const nextId = (used: Set<string>) => {
  let id = crypto.randomUUID()
  while (used.has(id)) id = crypto.randomUUID()
  used.add(id)
  return id
}

export async function importBackup(input: unknown, mode: ImportMode): Promise<ImportSummary> {
  const payload = validateBackupPayload(input)
  const existing =
    mode === 'merge'
      ? await Promise.all([
          database.notes.toArray(),
          database.collections.toArray(),
          database.webReferences.toArray(),
          database.boards.toArray(),
          database.boardGroups.toArray(),
        ])
      : ([[], [], [], [], []] as const)
  const usedNotes = new Set(existing[0].map((item) => item.id))
  const usedCollections = new Set(existing[1].map((item) => item.id))
  const usedReferences = new Set(existing[2].map((item) => item.id))
  const usedBoards = new Set(existing[3].map((item) => item.id))
  const usedGroups = new Set(existing[4].map((item) => item.id))
  const noteIds = new Map(
    payload.notes.map((item) => [
      item.id,
      mode === 'merge' && usedNotes.has(item.id) ? nextId(usedNotes) : (usedNotes.add(item.id), item.id),
    ]),
  )
  const collectionIds = new Map(
    payload.collections.map((item) => [
      item.id,
      mode === 'merge' && usedCollections.has(item.id)
        ? nextId(usedCollections)
        : (usedCollections.add(item.id), item.id),
    ]),
  )
  const referenceIds = new Map(
    payload.webReferences.map((item) => [
      item.id,
      mode === 'merge' && usedReferences.has(item.id)
        ? nextId(usedReferences)
        : (usedReferences.add(item.id), item.id),
    ]),
  )
  const groupIds = new Map(
    payload.boardGroups.map((item) => [
      item.id,
      mode === 'merge' && usedGroups.has(item.id) ? nextId(usedGroups) : (usedGroups.add(item.id), item.id),
    ]),
  )
  const boardIds = new Map(
    payload.boards.map((item) => [
      item.id,
      mode === 'merge' && usedBoards.has(item.id) ? nextId(usedBoards) : (usedBoards.add(item.id), item.id),
    ]),
  )
  const notes = payload.notes.map((item) => ({
    ...item,
    id: noteIds.get(item.id)!,
    collectionId: item.collectionId ? collectionIds.get(item.collectionId) : undefined,
    boardId: item.boardId ? boardIds.get(item.boardId) : undefined,
    widgetBoardId: item.widgetBoardId ? boardIds.get(item.widgetBoardId) : undefined,
    groupId: item.groupId ? groupIds.get(item.groupId) : undefined,
    content: item.content,
  })) as Note[]
  const collections = payload.collections.map((item) => ({
    ...item,
    id: collectionIds.get(item.id)!,
    parentId: item.parentId ? collectionIds.get(item.parentId) : undefined,
  }))
  const webReferences = payload.webReferences.map((item) => ({
    ...item,
    id: referenceIds.get(item.id)!,
    noteId: noteIds.get(item.noteId)!,
  }))
  const boards = payload.boards.map((item) => ({ ...item, id: boardIds.get(item.id)! }))
  const boardGroups = payload.boardGroups.map((item) => ({
    ...item,
    id: groupIds.get(item.id)!,
    boardId: boardIds.get(item.boardId)!,
  }))
  // “No group” is a view, never a persisted board group. Older backups may contain an Ungrouped group.
  const legacyUngroupedIds = new Set(
    boardGroups.filter((group) => group.name.trim().toLowerCase() === 'ungrouped').map((group) => group.id),
  )
  boardGroups.splice(
    0,
    boardGroups.length,
    ...boardGroups.filter((group) => !legacyUngroupedIds.has(group.id)),
  )
  notes.forEach((note) => {
    if (note.groupId && legacyUngroupedIds.has(note.groupId)) note.groupId = undefined
  })
  await database.transaction(
    'rw',
    database.notes,
    database.collections,
    database.webReferences,
    database.boards,
    database.boardGroups,
    async () => {
      if (mode === 'replace') {
        await database.boardGroups.clear()
        await database.webReferences.clear()
        await database.notes.clear()
        await database.collections.clear()
        await database.boards.clear()
      }
      await database.collections.bulkPut(collections)
      await database.notes.bulkPut(notes)
      await database.webReferences.bulkPut(webReferences)
      await database.boards.bulkPut(boards)
      await database.boardGroups.bulkPut(boardGroups)
    },
  )
  if (payload.widgetTemplates)
    storeTemplates(
      mode === 'replace'
        ? payload.widgetTemplates
        : mergeTemplates(loadSavedTemplates(), payload.widgetTemplates),
    )
  window.dispatchEvent(new Event('starkeep-notes-changed'))
  return {
    notes: notes.length,
    collections: collections.length,
    webReferences: webReferences.length,
    boards: boards.length,
    boardGroups: boardGroups.length,
    widgetTemplates: payload.widgetTemplates?.length ?? 0,
    mode,
  }
}
