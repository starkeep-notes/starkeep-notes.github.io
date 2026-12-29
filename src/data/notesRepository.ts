import { database } from './db'
import type { Note } from './types'

export const notesRepository = {
  async list(): Promise<Note[]> {
    const notes = await database.notes.toArray()
    return notes.sort((a, b) => b.updatedAt - a.updatedAt)
  },
  async add(note: Note): Promise<void> {
    await database.notes.add(note)
    window.dispatchEvent(new Event('starkeep-notes-changed'))
  },
  async save(note: Note): Promise<void> {
    await database.notes.put(note)
    window.dispatchEvent(new Event('starkeep-notes-changed'))
  },
  /** Change only the given fields, so a late save cannot undo a trash, restore or move made elsewhere. */
  async update(id: string, patch: Partial<Note>): Promise<Note> {
    const updated = await database.transaction('rw', database.notes, async () => {
      await database.notes.update(id, patch)
      return database.notes.get(id)
    })
    if (!updated) throw new Error('This note no longer exists.')
    window.dispatchEvent(new Event('starkeep-notes-changed'))
    return updated
  },
  /** Change several notes in one transaction, so either every change is saved or none is. */
  async updateMany(patches: ReadonlyMap<string, Partial<Note>>): Promise<void> {
    await database.transaction('rw', database.notes, () =>
      Promise.all([...patches].map(([id, patch]) => database.notes.update(id, patch))),
    )
    window.dispatchEvent(new Event('starkeep-notes-changed'))
  },
  async trash(id: string): Promise<void> {
    await database.notes.update(id, { deletedAt: Date.now() })
    window.dispatchEvent(new Event('starkeep-notes-changed'))
  },
  async restore(id: string): Promise<void> {
    await database.notes.update(id, { deletedAt: undefined })
    window.dispatchEvent(new Event('starkeep-notes-changed'))
  },
}
