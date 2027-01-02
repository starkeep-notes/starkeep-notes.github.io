import { useEffect, useState } from 'react'
import { BoardPage } from '../board/BoardPage'
import { NotesListPage } from './NotesListPage'
import { useBoardCards } from '../board/useBoardCards'
import { loadEditorsInBackground } from '../editor/lazyEditors'
import { useCreateNote, type CreateRequest } from './useCreateNote'
import { useNotebookData } from './useNotebookData'

/**
 * The board, the notes list and the trash. Their shared state lives here so that moving between them keeps
 * the loaded notes, the active board and the search text.
 */
export function NotebookPage({
  view,
  createRequest,
  onCreateHandled,
}: {
  view: 'board' | 'notes' | 'trash'
  createRequest?: CreateRequest | null
  onCreateHandled?: () => void
}) {
  const board = view === 'board'
  const data = useNotebookData(board)
  const [query, setQuery] = useState('')
  const cards = useBoardCards(data, query)
  const creation = useCreateNote({
    data,
    board,
    basePath: board ? '/board' : view === 'trash' ? '/trash' : '',
    widgetCount: cards.boardCards.filter((note) => note.isWidget).length,
    createRequest,
    onCreateHandled,
  })
  const { boardsLoaded } = data
  useEffect(() => {
    if (boardsLoaded) void loadEditorsInBackground()
  }, [boardsLoaded])
  const shared = { data, query, onQueryChange: setQuery, creation }
  return board ? (
    <BoardPage {...shared} cards={cards} createRequest={createRequest} onCreateHandled={onCreateHandled} />
  ) : (
    <NotesListPage {...shared} showTrash={view === 'trash'} />
  )
}
