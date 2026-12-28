import { useRef, useState } from 'react'
import { DndContext } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable'
import { useNavigate, useParams } from 'react-router-dom'
import type { BoardGroup, Note } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import type { BoardCardsView } from './useBoardCards'
import type { NoteCreation } from '../notebook/useCreateNote'
import { useBoardActions } from './useBoardActions'
import { useBoardSelection } from './useBoardSelection'
import { useBoardSettings } from './useBoardSettings'
import { useCardDrag } from './useCardDrag'
import { useLayoutKeys } from './useLayoutKeys'
import { notesRepository } from '../data/notesRepository'
import { NoteEditor } from '../editor/NoteEditor'
import { cardsForGroup } from './boardGroupDisplay'
import { boardCardBoardId, boardCardLayout, boardCardOrder } from './boardPlacement'
import { BoardCard } from './BoardCard'
import { BoardCardsSurface } from './BoardCardsSurface'
import { BoardGroupSection } from './BoardGroupSection'
import { BoardHeader } from './BoardHeader'
import { BoardSettings } from './BoardSettings'
import { BoardSummary } from './BoardSummary'
import { HiddenWidgets } from './HiddenWidgets'
import { QuickCapture } from './QuickCapture'

export function BoardPage({
  data,
  cards,
  query,
  onQueryChange,
  creation: { addNote, createNote },
}: {
  data: NotebookData
  cards: BoardCardsView
  query: string
  onQueryChange: (query: string) => void
  creation: NoteCreation
}) {
  const { noteId } = useParams()
  const navigate = useNavigate()
  const { notes, setNotes, boards, boardsLoaded, activeBoardId } = data
  const { activeGroups, boardCards, noGroupId, displayGroups } = cards
  const [groupName, setGroupName] = useState('')
  const [groupStatus, setGroupStatus] = useState('')
  const cardRefs = useRef(new Map<string, HTMLElement>())
  const groupRefs = useRef(new Map<string, HTMLElement>())
  const boardSettingsTriggerRef = useRef<HTMLButtonElement>(null)
  const actions = useBoardActions(data, cards)
  const selection = useBoardSelection(cardRefs, groupRefs)
  const settings = useBoardSettings({
    data,
    actions,
    triggerRef: boardSettingsTriggerRef,
    onDeselectCard: selection.deselectCard,
  })
  const drag = useCardDrag(cards, actions)
  useLayoutKeys(selection.selectedCardId, cards, actions)
  const selected = notes.find((note) => note.id === noteId && !note.deletedAt) ?? null
  const { activeBoard } = settings
  const hiddenWidgets = notes.filter(
    (note) =>
      !note.deletedAt && note.isWidget && note.widgetHidden && boardCardBoardId(note) === activeBoardId,
  )
  const openNote = (note: Note) => navigate(`/board/notes/${note.id}`)
  const trashNote = async (note: Note) => {
    await notesRepository.trash(note.id)
    navigate('/board')
    setNotes((current) => current.filter((item) => item.id !== note.id))
  }
  const createGroup = async () => {
    const name = groupName.trim()
    if (!activeBoardId || !name) {
      setGroupStatus('Enter a group name.')
      return
    }
    await actions.createGroup(name)
    setGroupName('')
    setGroupStatus('Group created locally.')
  }
  const deleteGroup = async (group: BoardGroup) => {
    if (!window.confirm(`Delete “${group.name}”? Its cards will move to “No group”.`)) return
    await actions.deleteGroup(group)
    setGroupStatus('Group deleted and cards moved to No group.')
  }
  const renderBoardCard = (note: Note) => {
    const key = `card:${note.id}`
    const layout = boardCardLayout(note)
    return (
      <BoardCard
        key={note.id}
        note={note}
        notes={notes}
        boards={boards}
        groups={activeGroups}
        selected={selection.selectedCardId === note.id}
        resizing={selection.resizeTarget === key}
        resizeWidth={selection.resizeValue(`${key}:width`, layout.width)}
        resizeHeight={selection.resizeValue(`${key}:height`, layout.height)}
        onSelect={() => selection.selectCard(note.id)}
        onEdit={() => openNote(note)}
        onUpdate={(patch) => void actions.updateBoardCard(note, patch)}
        onTrash={() => void trashNote(note)}
        onDuplicate={() => void actions.duplicateWidget(note)}
        onResize={() => selection.toggleResize(key)}
        onResizePreview={(axis, value) => selection.previewResize(`${key}:${axis}`, value)}
        onResizeEnd={(axis) => selection.clearResizePreview(`${key}:${axis}`)}
        onRef={(element) => {
          if (element) cardRefs.current.set(note.id, element)
          else cardRefs.current.delete(note.id)
        }}
      />
    )
  }
  const visibleGroupCards = (groupId: string) =>
    cardsForGroup(boardCards, groupId, noGroupId).sort(
      (a, b) => boardCardOrder(a) - boardCardOrder(b) || a.createdAt - b.createdAt,
    )
  return (
    <section className="board-view">
      {selected ? (
        <div className="board-editor">
          <NoteEditor
            key={selected.id}
            note={selected}
            onSaved={(updated) =>
              setNotes((current) => current.map((item) => (item.id === updated.id ? updated : item)))
            }
            onClose={() => navigate('/board')}
            backLabel="Board"
          />
        </div>
      ) : (
        <>
          <BoardHeader
            boards={boards}
            activeBoardId={activeBoardId}
            boardsLoaded={boardsLoaded}
            query={query}
            onQueryChange={onQueryChange}
            settings={settings}
            settingsTriggerRef={boardSettingsTriggerRef}
            onAddWidget={() => void createNote(true)}
          />
          {settings.open && <BoardSettings settings={settings} canDelete={boards.length > 1} />}
          <QuickCapture boardName={activeBoard?.name} onCapture={addNote} onOpen={openNote} />
          <BoardSummary cards={boardCards} onNewNote={() => void createNote()} onOpen={openNote} />
          <DndContext {...drag}>
            <SortableContext
              items={[
                ...visibleGroupCards(noGroupId),
                ...displayGroups.flatMap((group) => (group.collapsed ? [] : visibleGroupCards(group.id))),
              ].map((card) => card.id)}
              strategy={rectSortingStrategy}
            >
              <BoardCardsSurface>
                <section className="board-collection-groups" aria-labelledby="board-groups-heading">
                  <div className="board-section-heading">
                    <div>
                      <p className="eyebrow">Everything assigned to this board</p>
                      <h2 id="board-groups-heading">
                        {activeBoard ? `${activeBoard.name} cards` : 'Board cards'}
                      </h2>
                    </div>
                    <span className="hidden-widget-count">
                      {boardCards.length} {boardCards.length === 1 ? 'card' : 'cards'}
                    </span>
                  </div>
                  {hiddenWidgets.length > 0 && (
                    <HiddenWidgets
                      widgets={hiddenWidgets}
                      onShow={(widget) => void actions.updateBoardCard(widget, { widgetHidden: false })}
                    />
                  )}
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
                  {boardCards.length === 0 ? (
                    <div className="board-empty">
                      <span>✦</span>
                      <h2>{query ? 'No matching cards' : 'No cards on this board'}</h2>
                      <p>
                        {query
                          ? 'Try another search.'
                          : 'Create a note or widget to start filling your board.'}
                      </p>
                      {!query && (
                        <>
                          <button className="primary-button" type="button" onClick={() => void createNote()}>
                            ＋ New note
                          </button>
                          <button className="text-button" type="button" onClick={() => void createNote(true)}>
                            ＋ Add widget
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      {visibleGroupCards(noGroupId).length > 0 && (
                        <div
                          className="board-widget-grid board-unassigned-cards"
                          role="region"
                          aria-label="Ungrouped cards"
                        >
                          {visibleGroupCards(noGroupId).map(renderBoardCard)}
                        </div>
                      )}
                      {displayGroups.length > 0 && (
                        <div className="board-widget-groups">
                          {displayGroups.map((group) => (
                            <BoardGroupSection
                              key={group.id}
                              group={group}
                              cardCount={visibleGroupCards(group.id).length}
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
              </BoardCardsSurface>
            </SortableContext>
          </DndContext>
        </>
      )}
    </section>
  )
}
