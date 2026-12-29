import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'starkeep-active-board'
const listeners = new Set<() => void>()
let activeBoardId: string | undefined

/** The board last opened on this device; empty before there is one. */
export const getActiveBoardId = () => (activeBoardId ??= localStorage.getItem(STORAGE_KEY) ?? '')

/** Opens a board, wherever the change comes from, and remembers it for the next visit. */
export function setActiveBoardId(id: string) {
  if (id === getActiveBoardId()) return
  activeBoardId = id
  localStorage.setItem(STORAGE_KEY, id)
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useActiveBoardId = () => useSyncExternalStore(subscribe, getActiveBoardId)

/** The remembered board, or the first one if it was deleted or replaced by an import. */
export const existingBoardId = (id: string, boards: readonly { id: string }[]) =>
  boards.some((board) => board.id === id) ? id : (boards[0]?.id ?? '')
