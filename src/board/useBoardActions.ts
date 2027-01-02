import { useCallback } from 'react'
import type { Board, BoardGroup, Note, NoteStyle } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import type { BoardCardsView } from './useBoardCards'
import { duplicateCard } from './duplicateCard'
import { planCardMove, type CardDrop } from './cardOrder'
import { database } from '../data/db'
import { notesRepository } from '../data/notesRepository'
import {
  boardCardBoardId,
  boardCardBoardMovePatch,
  boardCardOrderPatch,
  nextBoardCardOrder,
} from './boardPlacement'

/** Where a card went, and whether that was saved or undone again. */
type MoveResult = { position: number; count: number; saved: boolean }

/** Changes to cards, groups and boards: each one saves to the database and updates what is on screen. */
export function useBoardActions(
  { notes, setNotes, setBoards, setBoardGroups, activeBoardId, setActiveBoardId, markCardEdit }: NotebookData,
  { activeGroups, allBoardCards, groupCards }: BoardCardsView,
) {
  const updateBoardCard = useCallback(
    async (note: Note, patch: Partial<Note>) => {
      const changesBoard = 'boardId' in patch || 'widgetBoardId' in patch
      let cardPatch = patch
      if (changesBoard) {
        const updatedCard = { ...note, ...patch }
        const destination = notes.filter(
          (item) =>
            item.id !== note.id &&
            !item.deletedAt &&
            (!item.isWidget || !item.widgetHidden) &&
            boardCardBoardId(item) === boardCardBoardId(updatedCard),
        )
        cardPatch = {
          ...patch,
          groupId: undefined,
          ...boardCardOrderPatch(nextBoardCardOrder(destination)),
        }
      }
      // Moving, resizing or pinning a card is not an edit, so it keeps its date.
      const updated = { ...note, ...cardPatch, updatedAt: 'content' in patch ? Date.now() : note.updatedAt }
      markCardEdit()
      setNotes((current) => current.map((item) => (item.id === note.id ? updated : item)))
      await notesRepository.save(updated)
    },
    [notes, markCardEdit, setNotes],
  )
  /**
   * Moves a card on screen at once, then saves both groups together; a failed save puts the cards back.
   * Returns null when the card is already there.
   * `updatedAt` stays as it is, because moving a card is not an edit.
   */
  const moveCard = useCallback(
    async (card: Note, drop: CardDrop): Promise<MoveResult | null> => {
      const placements = planCardMove(card, drop, groupCards)
      if (!placements.length) return null
      const patches = new Map(
        placements.map(({ id, groupId, order }) => [id, { groupId, ...boardCardOrderPatch(order) }]),
      )
      const destination = placements.filter(({ groupId }) => groupId === drop.groupId)
      const result = {
        position: destination.findIndex(({ id }) => id === card.id) + 1,
        count: destination.length,
      }
      const previous = new Map(
        notes.map(({ id, groupId, widgetOrder }) => [id, { groupId, widgetOrder }] as const),
      )
      markCardEdit()
      setNotes((current) =>
        current.map((item) => (patches.has(item.id) ? { ...item, ...patches.get(item.id) } : item)),
      )
      try {
        await notesRepository.updateMany(patches)
        return { ...result, saved: true }
      } catch {
        markCardEdit()
        setNotes((current) =>
          current.map((item) => {
            const patch = patches.get(item.id)
            // Leave a card alone if something else has moved it since.
            return patch && item.groupId === patch.groupId && item.widgetOrder === patch.widgetOrder
              ? { ...item, ...previous.get(item.id) }
              : item
          }),
        )
        return { ...result, saved: false }
      }
    },
    [groupCards, notes, markCardEdit, setNotes],
  )
  /**
   * Shows a note's new style at once, and puts the old one back if it cannot be saved.
   * `updatedAt` stays as it is, because this is not an edit of the text.
   */
  const styleNote = async (note: Note, style: NoteStyle) => {
    const show = (shown: NoteStyle | undefined, instead: NoteStyle | undefined) => {
      markCardEdit()
      setNotes((current) =>
        current.map((item) =>
          item.id === note.id && item.noteStyle === instead ? { ...item, noteStyle: shown } : item,
        ),
      )
    }
    show(style, note.noteStyle)
    try {
      await notesRepository.update(note.id, { noteStyle: style })
    } catch (error) {
      show(note.noteStyle, style)
      throw error
    }
  }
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
    return group
  }
  const updateGroup = async (group: BoardGroup, patch: Partial<BoardGroup>) => {
    const updated = { ...group, ...patch }
    setBoardGroups((current) => current.map((item) => (item.id === group.id ? updated : item)))
    await database.boardGroups.put(updated)
  }
  const deleteGroup = async (group: BoardGroup) => {
    const movedCards = groupCards(group.id)
    const orderById = new Map(movedCards.map((card, index) => [card.id, index]))
    await database.transaction('rw', database.boardGroups, database.notes, async () => {
      await database.notes
        .where('groupId')
        .equals(group.id)
        .modify((note) => {
          const order = orderById.get(note.id)
          note.groupId = undefined
          if (order !== undefined) note.widgetOrder = order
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
        }
      }),
    )
    setBoardGroups((current) => current.filter((item) => item.id !== group.id))
  }
  const duplicateWidget = async (note: Note) => {
    const duplicate = duplicateCard(note, nextBoardCardOrder(allBoardCards))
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
  /** Shows the new name at once, and puts the old one back if it cannot be saved. */
  const renameBoard = async (board: Board, name: string) => {
    const show = (shown: Board) =>
      setBoards((current) => current.map((item) => (item.id === board.id ? shown : item)))
    const updated = { ...board, name, updatedAt: Date.now() }
    show(updated)
    try {
      await database.boards.put(updated)
    } catch (error) {
      show(board)
      throw error
    }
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
    moveCard,
    styleNote,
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
