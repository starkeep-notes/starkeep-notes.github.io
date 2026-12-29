import { useCallback } from 'react'
import type { Board, BoardGroup, Note } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import type { BoardCardsView } from './useBoardCards'
import { database } from '../data/db'
import { notesRepository } from '../data/notesRepository'
import {
  boardCardBoardId,
  boardCardBoardMovePatch,
  boardCardOrderPatch,
  nextBoardCardOrder,
} from './boardPlacement'

/** Changes to cards, groups and boards: each one saves to the database and updates what is on screen. */
export function useBoardActions(
  { notes, setNotes, setBoards, setBoardGroups, activeBoardId, setActiveBoardId, markCardEdit }: NotebookData,
  { activeGroups, allBoardCards, groupCards }: BoardCardsView,
) {
  const updateBoardCard = useCallback(
    async (note: Note, patch: Partial<Note>) => {
      const changesBoard = 'boardId' in patch || 'widgetBoardId' in patch
      const changesGroup = 'groupId' in patch && patch.groupId !== note.groupId
      let cardPatch = patch
      if (changesBoard || changesGroup) {
        const updatedCard = { ...note, ...patch }
        const destination = changesBoard
          ? notes.filter(
              (item) =>
                item.id !== note.id &&
                !item.deletedAt &&
                (!item.isWidget || !item.widgetHidden) &&
                boardCardBoardId(item) === boardCardBoardId(updatedCard),
            )
          : groupCards(patch.groupId).filter((item) => item.id !== note.id)
        cardPatch = {
          ...patch,
          ...(changesBoard ? { groupId: undefined } : {}),
          ...boardCardOrderPatch(nextBoardCardOrder(destination)),
        }
      }
      const updated = { ...note, ...cardPatch, updatedAt: Date.now() }
      markCardEdit()
      setNotes((current) => current.map((item) => (item.id === note.id ? updated : item)))
      await notesRepository.save(updated)
    },
    [groupCards, notes, markCardEdit, setNotes],
  )
  const saveCardOrder = useCallback(
    async (items: Note[], groupId: string | undefined) => {
      const timestamp = Date.now()
      const updated = items.map((item, index) => ({
        ...item,
        groupId,
        ...boardCardOrderPatch(index),
        updatedAt: timestamp,
      }))
      await Promise.all(updated.map((item) => notesRepository.save(item)))
      setNotes((current) => current.map((item) => updated.find((changed) => changed.id === item.id) ?? item))
    },
    [setNotes],
  )
  const createGroup = async (name: string) => {
    const group: BoardGroup = {
      id: crypto.randomUUID(),
      boardId: activeBoardId,
      name,
      order: activeGroups.length,
      columnSpan: 1,
      verticalSize: 'normal',
      collapsed: false,
    }
    await database.boardGroups.add(group)
    setBoardGroups((current) => [...current, group])
  }
  const updateGroup = async (group: BoardGroup, patch: Partial<BoardGroup>) => {
    const updated = { ...group, ...patch }
    setBoardGroups((current) => current.map((item) => (item.id === group.id ? updated : item)))
    await database.boardGroups.put(updated)
  }
  const deleteGroup = async (group: BoardGroup) => {
    const movedCards = groupCards(group.id)
    const orderById = new Map(movedCards.map((card, index) => [card.id, index]))
    const updatedAt = Date.now()
    await database.transaction('rw', database.boardGroups, database.notes, async () => {
      await database.notes
        .where('groupId')
        .equals(group.id)
        .modify((note) => {
          const order = orderById.get(note.id)
          note.groupId = undefined
          if (order !== undefined) note.widgetOrder = order
          note.updatedAt = updatedAt
        })
      await database.boardGroups.delete(group.id)
    })
    setNotes((current) =>
      current.map((note) => {
        if (note.groupId !== group.id) return note
        const order = orderById.get(note.id)
        return {
          ...note,
          groupId: undefined,
          ...(order !== undefined ? boardCardOrderPatch(order) : {}),
          updatedAt,
        }
      }),
    )
    setBoardGroups((current) => current.filter((item) => item.id !== group.id))
  }
  const duplicateWidget = async (note: Note) => {
    const timestamp = Date.now()
    const duplicate: Note = {
      ...note,
      id: crypto.randomUUID(),
      title: `${note.title} copy`,
      widgetPinned: false,
      widgetHidden: false,
      widgetOrder: nextBoardCardOrder(allBoardCards),
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await notesRepository.add(duplicate)
    setNotes((current) => [...current, duplicate])
  }
  const createBoard = async (name: string) => {
    const timestamp = Date.now()
    const newBoard: Board = { id: crypto.randomUUID(), name, createdAt: timestamp, updatedAt: timestamp }
    await database.boards.add(newBoard)
    setBoards((current) => [...current, newBoard])
    setActiveBoardId(newBoard.id)
    return newBoard
  }
  const renameBoard = async (board: Board, name: string) => {
    const updated = { ...board, name, updatedAt: Date.now() }
    await database.boards.put(updated)
    setBoards((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    return updated
  }
  /** Moves the deleted board's cards to the replacement and makes that board active. */
  const deleteBoard = async (board: Board, replacement: Board) => {
    const movedAt = Date.now()
    await database.transaction('rw', database.boards, database.notes, database.boardGroups, async () => {
      await database.notes.toCollection().modify((note) => {
        if (
          note.boardId !== board.id &&
          note.widgetBoardId !== board.id &&
          boardCardBoardId(note) !== board.id
        )
          return
        Object.assign(note, boardCardBoardMovePatch(note, board.id, replacement.id), {
          groupId: undefined,
          updatedAt: movedAt,
        })
      })
      await database.boardGroups.where('boardId').equals(board.id).delete()
      await database.boards.delete(board.id)
    })
    setNotes((current) =>
      current.map((note) =>
        note.boardId === board.id || note.widgetBoardId === board.id || boardCardBoardId(note) === board.id
          ? {
              ...note,
              ...boardCardBoardMovePatch(note, board.id, replacement.id),
              groupId: undefined,
              updatedAt: movedAt,
            }
          : note,
      ),
    )
    setBoardGroups((current) => current.filter((group) => group.boardId !== board.id))
    setBoards((current) => current.filter((item) => item.id !== board.id))
    setActiveBoardId(replacement.id)
  }
  return {
    updateBoardCard,
    saveCardOrder,
    createGroup,
    updateGroup,
    deleteGroup,
    duplicateWidget,
    createBoard,
    renameBoard,
    deleteBoard,
  }
}

export type BoardActions = ReturnType<typeof useBoardActions>
