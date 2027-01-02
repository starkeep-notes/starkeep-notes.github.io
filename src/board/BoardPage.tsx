import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DndContext } from '@dnd-kit/core'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import type { Board, BoardGroup, Note, NoteStyle } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import { matchesCardSearch, type BoardCardsView } from './useBoardCards'
import type { CreateRequest, NoteCreation } from '../notebook/useCreateNote'
import { usePhone } from '../app/usePhone'
import { useBoardActions } from './useBoardActions'
import { useBoardSelection } from './useBoardSelection'
import { useCardDrag } from './useCardDrag'
import { useLayoutKeys } from './useLayoutKeys'
import { notesRepository } from '../data/notesRepository'
import { LazyNoteEditor } from '../editor/LazyNoteEditor'
import type { CardDrop } from './cardOrder'
import { boardCardBoardId, boardCardLayout } from './boardPlacement'
import { BoardCard } from './BoardCard'
import { BoardGroupSection } from './BoardGroupSection'
import { BoardHeader } from './BoardHeader'
import { BoardSummary } from './BoardSummary'
import { BoardTitle } from './BoardTitle'
import { CardDragLayer } from './CardDragLayer'
import { HiddenWidgets } from './HiddenWidgets'
import { QuickCapture } from './QuickCapture'
import { StylePanel } from './StylePanel'
import type { GridSize } from './gridResize'
import { UngroupedCards } from './UngroupedCards'
import { WidgetGallery } from './WidgetGallery'
import type { GalleryItem } from './galleryItems'
import { parseWidgetDocument } from '../document/widgetDocument'

export function BoardPage({
  data,
  cards,
  query,
  onQueryChange,
  creation: { addNote, createNote },
  createRequest,
  onCreateHandled,
}: {
  data: NotebookData
  cards: BoardCardsView
  query: string
  onQueryChange: (query: string) => void
  creation: NoteCreation
  /** The W key, the Ctrl+K menu or the phone's New sheet asked for a widget or a group. */
  createRequest?: CreateRequest | null
  onCreateHandled?: () => void
}) {
  const { noteId } = useParams()
  const navigate = useNavigate()
  const phone = usePhone()
  const location = useLocation()
  const { notes, setNotes, boards, boardsLoaded, activeBoardId, setActiveBoardId } = data
  const { activeGroups, allBoardCards, boardCards, displayGroups, visibleGroupCards } = cards
  const [groupName, setGroupName] = useState('')
  const [groupStatus, setGroupStatus] = useState('')
  const [status, setStatus] = useState({ message: '', failed: false })
  const cardRefs = useRef(new Map<string, HTMLElement>())
  const groupRefs = useRef(new Map<string, HTMLElement>())
  const actions = useBoardActions(data, cards)
  const selected = notes.find((note) => note.id === noteId && !note.deletedAt) ?? null
  // Remembering where it was opened closes the panel when a card or another page opens.
  const [styling, setStyling] = useState<{ id: string; size: GridSize; at: string } | null>(null)
  const styledNote =
    styling?.at === location.key
      ? cards.boardCards.find((note) => note.id === styling.id && !note.isWidget)
      : undefined
  const covered = selected !== null || styledNote !== undefined
  const selection = useBoardSelection(cardRefs, groupRefs, covered)
  const { moveCard: saveMove } = actions
  const moveCard = useCallback(
    async (card: Note, drop: CardDrop) => {
      const name = drop.groupId ? activeGroups.find((group) => group.id === drop.groupId)?.name : 'No group'
      const hadFocus = cardRefs.current.get(card.id)?.contains(document.activeElement)
      const preventScroll = !document.activeElement?.matches(':focus-visible')
      const saving = saveMove(card, drop)
      // Moving a card in the page takes the focus off it. A collapsed group stands in for its cards.
      if (hadFocus)
        requestAnimationFrame(() =>
          (cardRefs.current.get(card.id) ?? groupRefs.current.get(drop.groupId ?? ''))?.focus({
            preventScroll,
          }),
        )
      const result = await saving
      if (!result) return
      setStatus({
        message: result.saved
          ? `Moved ${card.title} to ${name}, position ${result.position} of ${result.count}.`
          : `${card.title} could not be moved, so it is back where it was.`,
        failed: !result.saved,
      })
    },
    [activeGroups, saveMove],
  )
  const drag = useCardDrag(allBoardCards, moveCard)
  const isDropTarget = (groupId?: string) => drag.target !== null && drag.target.drop.groupId === groupId
  // In an open editor or panel the arrow keys do something else, and must not move the card behind it.
  useLayoutKeys(covered ? '' : selection.selectedCardId, cards, actions, moveCard)
  const activeBoard = boards.find((board) => board.id === activeBoardId)
  const hiddenWidgets = notes.filter(
    (note) =>
      !note.deletedAt && note.isWidget && note.widgetHidden && boardCardBoardId(note) === activeBoardId,
  )
  const viewRef = useRef<HTMLElement>(null)
  const scrollBeforeEditing = useRef(0)
  const openNote = (note: Note) => {
    scrollBeforeEditing.current = viewRef.current?.parentElement?.scrollTop ?? 0
    navigate(`/board/notes/${note.id}`)
  }
  // The editor takes the board's place, so return to the same spot when it closes.
  const editing = selected !== null
  useLayoutEffect(() => {
    if (editing || !scrollBeforeEditing.current) return
    viewRef.current?.parentElement?.scrollTo(0, scrollBeforeEditing.current)
    scrollBeforeEditing.current = 0
  }, [editing])
  const trashNote = async (note: Note) => {
    await notesRepository.trash(note.id)
    navigate('/board')
    setNotes((current) => current.filter((item) => item.id !== note.id))
    setStatus({ message: `Moved ${note.title} to the trash.`, failed: false })
  }
  /** Runs a change and says how it went; failures are shown on screen too. */
  const changeBoard = async (change: () => Promise<unknown>, done: string, failure: string) => {
    try {
      await change()
      setStatus({ message: done, failed: false })
    } catch {
      setStatus({ message: failure, failed: true })
    }
  }
  // Remembering where it was opened closes the gallery when a card or another page opens.
  const [galleryLocation, setGalleryLocation] = useState<string | null>(null)
  const { deselectCard } = selection
  const openGallery = () => {
    // A selected card would react to the arrow keys and Escape.
    deselectCard()
    // Lets the same message be announced again after the next widget.
    setStatus({ message: '', failed: false })
    setGalleryLocation(location.key)
  }
  const newGroupId = useRef('')
  // Like a new card, the group appears some renders after it is saved.
  useLayoutEffect(() => {
    const group = groupRefs.current.get(newGroupId.current)
    if (!group) return
    newGroupId.current = ''
    group.focus({ preventScroll: true })
    group.scrollIntoView({ block: 'center' })
  })
  const addGroup = async (name: string) => {
    const group = await actions.createGroup(name)
    // With a search that finds no cards, the groups are not shown either.
    if (query && boardCards.length === 0) onQueryChange('')
    newGroupId.current = group.id
  }
  const answerRequest = (request: CreateRequest) => {
    if (request.kind === 'widget') openGallery()
    else if (request.kind === 'group')
      void changeBoard(
        () => addGroup(request.name),
        `Created the group ${request.name}.`,
        `The group ${request.name} could not be created.`,
      )
  }
  const answerRequestRef = useRef(answerRequest)
  useEffect(() => {
    answerRequestRef.current = answerRequest
  })
  const answeredRequest = useRef<CreateRequest | null>(null)
  useEffect(() => {
    // Notes are made by `useCreateNote`. A group needs its board, which may still be loading.
    if (!createRequest || createRequest.kind === 'note' || noteId || !activeBoardId) return
    if (createRequest === answeredRequest.current) return
    answeredRequest.current = createRequest
    answerRequestRef.current(createRequest)
    onCreateHandled?.()
  }, [createRequest, noteId, activeBoardId, onCreateHandled])
  const newCardId = useRef('')
  // After every render, because the new card appears some renders after it is saved.
  useLayoutEffect(() => {
    const card = cardRefs.current.get(newCardId.current)
    if (!card) return
    newCardId.current = ''
    card.focus({ preventScroll: true })
    card.scrollIntoView({ block: 'center' })
  })
  const addFromGallery = async ({ name, template, accent }: GalleryItem) => {
    try {
      const note = await addNote(
        { title: name, content: parseWidgetDocument(template), widgetStyle: accent },
        true,
      )
      if (!matchesCardSearch(note, query)) onQueryChange('')
      newCardId.current = note.id
      selection.selectCard(note.id)
      setStatus({ message: `${name} added to your board`, failed: false })
    } catch {
      setStatus({ message: `${name} could not be added.`, failed: true })
    }
  }
  const addBlankWidget = () =>
    void createNote(true).catch(() =>
      setStatus({ message: 'A new widget could not be created.', failed: true }),
    )
  const openStyle = (note: Note) => {
    const card = cardRefs.current.get(note.id)
    if (!card) return
    // Lets the same message be announced again after the next change.
    setStatus({ message: '', failed: false })
    setStyling({
      id: note.id,
      size: { width: card.offsetWidth, height: card.offsetHeight },
      at: location.key,
    })
  }
  const closeStyle = (note: Note) => {
    setStyling(null)
    // The panel gives the focus back to the Style button, except in browsers that do not focus what is clicked.
    requestAnimationFrame(() => {
      const card = cardRefs.current.get(note.id)
      card?.scrollIntoView({ block: 'nearest' })
      if (card && !card.contains(document.activeElement)) card.focus({ preventScroll: true })
    })
  }
  const saveStyle = async (note: Note, style?: NoteStyle) => {
    closeStyle(note)
    if (!style) return
    await changeBoard(
      () => actions.styleNote(note, style),
      `Style changed for ${note.title}.`,
      `The style of ${note.title} could not be saved, so it has its old look back.`,
    )
  }
  const switchBoard = (board: Board) => {
    setActiveBoardId(board.id)
    selection.deselectCard()
    setStatus({ message: `Switched to ${board.name}.`, failed: false })
  }
  const createBoard = (name: string) => {
    selection.deselectCard()
    void changeBoard(() => actions.createBoard(name), `Created ${name}.`, `${name} could not be created.`)
  }
  const renameBoard = (board: Board, name: string) =>
    void changeBoard(
      () => actions.renameBoard(board, name),
      `Renamed to ${name}.`,
      `${board.name} could not be renamed.`,
    )
  const deleteBoard = (board: Board) => {
    const replacement = boards.find((item) => item.id !== board.id)
    if (
      !replacement ||
      !window.confirm(`Delete “${board.name}”? Its cards will move to “${replacement.name}”.`)
    )
      return
    selection.deselectCard()
    void changeBoard(
      () => actions.deleteBoard(board, replacement),
      `Deleted ${board.name}. Its cards are now in ${replacement.name}.`,
      `${board.name} could not be deleted.`,
    )
  }
  const createGroup = async () => {
    const name = groupName.trim()
    if (!activeBoardId || !name) {
      setGroupStatus('Enter a group name.')
      return
    }
    await addGroup(name)
    setGroupName('')
    setGroupStatus('Group created locally.')
  }
  const deleteGroup = async (group: BoardGroup) => {
    if (!window.confirm(`Delete “${group.name}”? Its cards will move to “No group”.`)) return
    await actions.deleteGroup(group)
    // The phone layout has no form to say it in.
    if (phone) setStatus({ message: `Deleted the group ${group.name}.`, failed: false })
    else setGroupStatus('Group deleted and cards moved to No group.')
  }
  const renderBoardCard = (note: Note) => {
    const key = `card:${note.id}`
    return (
      <BoardCard
        key={note.id}
        note={note}
        notes={notes}
        boards={boards}
        groups={activeGroups}
        selected={selection.selectedCardId === note.id}
        size={selection.sizeOf(key, boardCardLayout(note))}
        showToolbar={selection.selectedCardId === note.id && !drag.draggedCard}
        actions={{
          onEdit: () => openNote(note),
          onStyle: () => openStyle(note),
          onUpdate: (patch) => void actions.updateBoardCard(note, patch),
          onMove: (groupId) => void moveCard(note, { groupId }),
          onTrash: () => void trashNote(note),
          onDuplicate: () => void actions.duplicateWidget(note),
        }}
        onSelect={() => selection.selectCard(note.id)}
        onResizePreview={(size) => selection.previewResize(key, size)}
        onRef={(element) => {
          if (element) cardRefs.current.set(note.id, element)
          else cardRefs.current.delete(note.id)
        }}
      />
    )
  }
  const ungroupedCards = visibleGroupCards()
  return (
    <section className="board-view" ref={viewRef}>
      {selected ? (
        <div className="board-editor">
          <LazyNoteEditor
            key={selected.id}
            note={selected}
            onSaved={(updated) =>
              setNotes((current) => current.map((item) => (item.id === updated.id ? updated : item)))
            }
            onClose={() => navigate('/board')}
            onTrashChange={() => void trashNote(selected)}
            backLabel="Board"
          />
        </div>
      ) : (
        <>
          <BoardHeader
            title={
              activeBoard && (
                <BoardTitle
                  board={activeBoard}
                  phone={phone}
                  boards={boards}
                  onSwitch={switchBoard}
                  onCreate={createBoard}
                  onRename={(name) => renameBoard(activeBoard, name)}
                  onDelete={() => deleteBoard(activeBoard)}
                />
              )
            }
            phone={phone}
            query={query}
            onQueryChange={onQueryChange}
            onAddWidget={openGallery}
          />
          <QuickCapture boardName={activeBoard?.name} onCapture={addNote} onOpen={openNote} />
          <BoardSummary
            // On a phone the line stays the same while searching.
            cards={phone ? allBoardCards : boardCards}
            loaded={boardsLoaded}
            phone={phone}
            onNewNote={() => void createNote()}
            onOpen={openNote}
          />
          <DndContext {...drag.contextProps}>
            <div className={`board-cards-surface ${drag.draggedCard ? 'is-card-dragging' : ''}`}>
              <section
                className="board-collection-groups"
                aria-label={phone ? 'Cards' : undefined}
                aria-labelledby={phone ? undefined : 'board-groups-heading'}
              >
                {!phone && (
                  <div className="board-section-heading">
                    <h2 id="board-groups-heading">Cards</h2>
                    <span className="hidden-widget-count">
                      {boardCards.length} {boardCards.length === 1 ? 'card' : 'cards'}
                    </span>
                  </div>
                )}
                {hiddenWidgets.length > 0 && (
                  <HiddenWidgets
                    widgets={hiddenWidgets}
                    onShow={(widget) => void actions.updateBoardCard(widget, { widgetHidden: false })}
                  />
                )}
                {!phone && (
                  <form
                    className="group-create"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void createGroup()
                    }}
                  >
                    <label>
                      New group
                      <input value={groupName} onChange={(event) => setGroupName(event.target.value)} />
                    </label>
                    <button className="text-button" type="submit">
                      Add group
                    </button>
                    {groupStatus && <span role="status">{groupStatus}</span>}
                  </form>
                )}
                {!boardsLoaded ? null : boardCards.length === 0 && (query || displayGroups.length === 0) ? (
                  <div className="board-empty">
                    <span>✦</span>
                    <h2>{query ? 'No matching cards' : 'No cards on this board'}</h2>
                    <p>
                      {query ? 'Try another search.' : 'Create a note or widget to start filling your board.'}
                    </p>
                    {!query && (
                      <>
                        <button className="primary-button" type="button" onClick={() => void createNote()}>
                          ＋ New note
                        </button>
                        <button className="text-button" type="button" onClick={openGallery}>
                          ＋ Add widget
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {(ungroupedCards.length > 0 || displayGroups.length > 0) && (
                      <UngroupedCards isEmpty={ungroupedCards.length === 0} isDropTarget={isDropTarget()}>
                        {ungroupedCards.map(renderBoardCard)}
                      </UngroupedCards>
                    )}
                    {displayGroups.length > 0 && (
                      <div className="board-widget-groups">
                        {displayGroups.map((group) => (
                          <BoardGroupSection
                            key={group.id}
                            group={group}
                            cardCount={visibleGroupCards(group.id).length}
                            isDropTarget={isDropTarget(group.id)}
                            selection={selection}
                            onUpdate={(patch) => void actions.updateGroup(group, patch)}
                            onDelete={() => void deleteGroup(group)}
                            onRef={(element) => {
                              if (element) groupRefs.current.set(group.id, element)
                              else groupRefs.current.delete(group.id)
                            }}
                          >
                            {visibleGroupCards(group.id).map(renderBoardCard)}
                          </BoardGroupSection>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
            <CardDragLayer card={drag.draggedCard} notes={notes} line={drag.target?.line} />
          </DndContext>
          <p className={status.failed ? 'board-move-error' : 'sr-only'} role="status">
            {status.message}
          </p>
          {styledNote && styling && (
            <StylePanel
              note={styledNote}
              notes={notes}
              size={styling.size}
              onDone={(style) => void saveStyle(styledNote, style)}
              onClose={() => closeStyle(styledNote)}
            />
          )}
          {galleryLocation === location.key && (
            <WidgetGallery
              notes={notes}
              onAdd={(item) => void addFromGallery(item)}
              onAddBlank={addBlankWidget}
              onClose={() => setGalleryLocation(null)}
            />
          )}
        </>
      )}
    </section>
  )
}
