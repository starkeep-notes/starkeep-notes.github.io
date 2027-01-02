import type { Note } from '../data/types'
import { notePreview } from '../notebook/notePreview'

export function BoardSummary({
  cards,
  phone,
  onNewNote,
  onOpen,
}: {
  cards: Note[]
  phone: boolean
  onNewNote: () => void
  onOpen: (note: Note) => void
}) {
  const boardNotes = cards.filter((note) => !note.isWidget)
  const pinnedNotes = cards.filter((note) => note.isWidget && note.widgetPinned)
  const latestNote = boardNotes.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const latestText = latestNote ? notePreview(latestNote) : ''
  if (phone)
    return (
      <p className="board-glance">
        {latestNote ? (
          <>
            <span>
              {boardNotes.length} {boardNotes.length === 1 ? 'note' : 'notes'} · Latest:
            </span>
            <button type="button" onClick={() => onOpen(latestNote)}>
              {latestNote.title}
            </button>
          </>
        ) : (
          'No notes yet. Your first one can start right here.'
        )}
      </p>
    )
  return (
    <section className="board-summary" aria-label="Notebook summary">
      <article className="summary-card summary-welcome">
        <div className="summary-card-top">
          <h2>Good to see you</h2>
          <span className="summary-badge">Local-first</span>
        </div>
        <p>
          {boardNotes.length
            ? `You have ${boardNotes.length} ${boardNotes.length === 1 ? 'note' : 'notes'} ready to revisit.`
            : 'Start with a note and make this space yours.'}
        </p>
        <button className="summary-action" type="button" onClick={onNewNote}>
          ＋ New note
        </button>
      </article>
      <article className="summary-card">
        <div className="summary-card-top">
          <h2>Notes</h2>
          <span className="summary-badge">Library</span>
        </div>
        <strong className="summary-number">{boardNotes.length}</strong>
        <p>Ideas saved in your notebook</p>
      </article>
      <article className="summary-card">
        <div className="summary-card-top">
          <h2>Pinned widgets</h2>
          <span className="summary-badge">Focus</span>
        </div>
        <strong className="summary-number">{pinnedNotes.length}</strong>
        <p>Widgets kept close at hand</p>
      </article>
      <article className="summary-card summary-latest">
        <h2>Latest note</h2>
        {latestNote ? (
          <button className="summary-note-link" type="button" onClick={() => onOpen(latestNote)}>
            <strong>{latestNote.title}</strong>
            {latestText && <span>{latestText}</span>}
          </button>
        ) : (
          <p>No notes yet. Capture an idea to see it here.</p>
        )}
      </article>
    </section>
  )
}
