import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Note } from '../data/types'
import type { NotebookData } from './useNotebookData'
import { notesRepository } from '../data/notesRepository'
import { plainContent } from '../editor/editorDraft'
import { boardCardBoardId, nextBoardCardOrder } from '../board/boardPlacement'

/** Asking for a widget opens the board's gallery, so the board handles that itself, and groups as well. */
export type CreateRequest = { kind: 'note' | 'widget' } | { kind: 'group'; name: string }
type NewCard = Pick<Note, 'title' | 'content' | 'widgetStyle'>

export function useCreateNote({
  data: { activeBoardId, setNotes, markCardEdit },
  board,
  basePath,
  widgetCount,
  createRequest,
  onCreateHandled,
}: {
  data: NotebookData
  board: boolean
  basePath: string
  /** Where a widget made outside the board is ordered. */
  widgetCount: number
  createRequest?: CreateRequest | null
  onCreateHandled?: () => void
}) {
  const navigate = useNavigate()
  const handledRequest = useRef<CreateRequest | null>(null)
  const addNote = useCallback(
    async (card: NewCard, asWidget: boolean) => {
      const timestamp = Date.now()
      const existingCards = board
        ? (await notesRepository.list()).filter(
            (note) =>
              !note.deletedAt &&
              (!note.isWidget || !note.widgetHidden) &&
              boardCardBoardId(note) === activeBoardId,
          )
        : []
      const widgetOrder = board ? nextBoardCardOrder(existingCards) : asWidget ? widgetCount : undefined
      const note: Note = {
        id: crypto.randomUUID(),
        ...card,
        boardId: !asWidget && board ? activeBoardId || undefined : undefined,
        isWidget: asWidget,
        widgetStyle: asWidget ? (card.widgetStyle ?? 'cream') : undefined,
        widgetBoardId: asWidget ? activeBoardId || undefined : undefined,
        groupId: undefined,
        widgetOrder,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      markCardEdit()
      await notesRepository.add(note)
      setNotes((current) => [note, ...current])
      return note
    },
    [widgetCount, activeBoardId, board, markCardEdit, setNotes],
  )
  const createNote = useCallback(
    async (asWidget = false) => {
      const title = asWidget ? 'Untitled widget' : 'Untitled note'
      const note = await addNote({ title, content: plainContent('') }, asWidget)
      navigate(`${basePath}/notes/${note.id}`)
    },
    [addNote, navigate, basePath],
  )
  useEffect(() => {
    // A board card needs its board, which may still be loading.
    if (createRequest?.kind !== 'note' || createRequest === handledRequest.current) return
    if (board && !activeBoardId) return
    handledRequest.current = createRequest
    void createNote().finally(() => onCreateHandled?.())
  }, [createRequest, onCreateHandled, createNote, board, activeBoardId])
  return { addNote, createNote }
}

export type NoteCreation = ReturnType<typeof useCreateNote>
