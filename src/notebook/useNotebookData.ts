import { useCallback, useEffect, useRef, useState } from 'react'
import type { Board, BoardGroup, Collection, Note } from '../data/types'
import { database } from '../data/db'
import { notesRepository } from '../data/notesRepository'
import { existingBoardId, getActiveBoardId, setActiveBoardId, useActiveBoardId } from './activeBoard'
import { boardCardBoardId, boardCardLayoutPatch } from '../board/boardPlacement'

/** The stored notebook as the board, the notes list and the trash all see it. */
export function useNotebookData(board: boolean) {
  const [notes, setNotes] = useState<Note[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [boards, setBoards] = useState<Board[]>([])
  const [boardGroups, setBoardGroups] = useState<BoardGroup[]>([])
  const [boardsLoaded, setBoardsLoaded] = useState(false)
  const activeBoardId = useActiveBoardId()
  const boardInitialization = useRef(false)
  const cardEdits = useRef(0)
  /** Call before saving a card, so a load already in progress does not replace it. */
  const markCardEdit = useCallback(() => {
    cardEdits.current++
  }, [])
  useEffect(() => {
    // Checked once: a later load may have started before a board that was just added.
    let checkedBoard = false
    const refresh = () => {
      const editsAtStart = cardEdits.current
      void Promise.all([
        notesRepository.list(),
        database.collections.toArray(),
        database.boards.toArray(),
        database.boardGroups.toArray(),
      ]).then(([loadedNotes, loadedCollections, loadedBoards, loadedGroups]) => {
        // A card edited while loading makes these notes stale; saving that edit triggers another refresh.
        if (cardEdits.current === editsAtStart) setNotes(loadedNotes)
        setCollections(loadedCollections)
        setBoardGroups(loadedGroups.sort((a, b) => a.order - b.order))
        setBoards(loadedBoards.sort((a, b) => a.createdAt - b.createdAt))
        setBoardsLoaded(true)
        if (!checkedBoard || !getActiveBoardId())
          setActiveBoardId(existingBoardId(getActiveBoardId(), loadedBoards))
        checkedBoard = true
      })
    }
    refresh()
    window.addEventListener('starkeep-notes-changed', refresh)
    return () => window.removeEventListener('starkeep-notes-changed', refresh)
  }, [])
  useEffect(() => {
    if (!board || !boardsLoaded || boards.length || boardInitialization.current) return
    boardInitialization.current = true
    const timestamp = Date.now()
    const personal: Board = {
      id: crypto.randomUUID(),
      name: 'Personal',
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    void database
      .transaction('rw', database.boards, database.notes, async () => {
        await database.boards.add(personal)
        await database.notes.toCollection().modify((note) => {
          if (boardCardBoardId(note)) return
          if (note.isWidget) note.widgetBoardId = personal.id
          else note.boardId = personal.id
        })
      })
      .then(() => {
        setBoards([personal])
        setBoardGroups([])
        setActiveBoardId(personal.id)
        setNotes((current) =>
          current.map((note) =>
            boardCardBoardId(note)
              ? note
              : { ...note, ...boardCardLayoutPatch(note, { boardId: personal.id }), groupId: undefined },
          ),
        )
      })
  }, [board, boardsLoaded, boards.length, notes])
  useEffect(() => {
    if (!board || !boardsLoaded || boards.length === 0) return
    const boardId = boards[0].id
    const hasUnassignedItems = notes.some((note) => !boardCardBoardId(note))
    if (!hasUnassignedItems) return
    void database.notes
      .toCollection()
      .modify((note) => {
        if (!boardCardBoardId(note)) {
          if (note.isWidget) note.widgetBoardId = boardId
          else note.boardId = boardId
        }
      })
      .then(() =>
        setNotes((current) =>
          current.map((note) =>
            boardCardBoardId(note) ? note : { ...note, ...boardCardLayoutPatch(note, { boardId }) },
          ),
        ),
      )
  }, [board, boardsLoaded, boards, notes])
  return {
    notes,
    setNotes,
    collections,
    boards,
    setBoards,
    boardGroups,
    setBoardGroups,
    boardsLoaded,
    activeBoardId,
    setActiveBoardId,
    markCardEdit,
  }
}

export type NotebookData = ReturnType<typeof useNotebookData>
