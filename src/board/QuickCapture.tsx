import { useRef, useState, type FormEvent } from 'react'
import { usePhone } from '../app/usePhone'
import { captureCard } from './captureCard'
import type { Note } from '../data/types'

const DRAFT_KEY = 'starkeep-quick-capture'

export function QuickCapture({
  boardName,
  onCapture,
  onOpen,
}: {
  /** Undefined until a board is ready to receive cards. */
  boardName?: string
  onCapture: (card: Pick<Note, 'title' | 'content'>, asWidget: boolean) => Promise<Note>
  onOpen: (note: Note) => void
}) {
  const phone = usePhone()
  // Opening a card or another page unmounts the board, so unsaved text is kept for this tab.
  const [text, setText] = useState(() => sessionStorage.getItem(DRAFT_KEY) ?? '')
  const [saved, setSaved] = useState<{ note: Note; boardName: string } | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const changeText = (value: string) => {
    setText(value)
    if (value) sessionStorage.setItem(DRAFT_KEY, value)
    else sessionStorage.removeItem(DRAFT_KEY)
  }
  const capture = async (asWidget: boolean) => {
    if (saving || !boardName) return
    inputRef.current?.focus()
    const card = captureCard(text, asWidget)
    if (!card) {
      // A second Enter after saving should not replace the confirmation.
      if (!saved) setError('Type something to save first.')
      return
    }
    setSaved(null)
    setError('')
    setSaving(true)
    try {
      const note = await onCapture(card, asWidget)
      changeText('')
      setSaved({ note, boardName })
    } catch {
      setError('This could not be saved. Your text is still here, so try again.')
    } finally {
      setSaving(false)
    }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void capture(false)
  }
  return (
    <form className={`quick-capture ${text.trim() ? 'is-writing' : ''}`} onSubmit={submit}>
      <label className="sr-only" htmlFor="quick-capture-text">
        Quick capture
      </label>
      <textarea
        ref={inputRef}
        id="quick-capture-text"
        rows={1}
        value={text}
        readOnly={saving}
        placeholder="What do you want to keep close?"
        enterKeyHint={phone ? 'done' : undefined}
        aria-describedby={phone ? undefined : 'quick-capture-help'}
        onChange={(event) => changeText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
          event.preventDefault()
          void capture(false)
        }}
      />
      <div className="quick-capture-actions">
        <button className="primary-button" type="submit" disabled={!boardName}>
          Save note
        </button>
        <button
          className="board-layout-button"
          type="button"
          disabled={!boardName}
          onClick={() => void capture(true)}
        >
          Save as widget
        </button>
      </div>
      <div className="quick-capture-footer">
        {!phone && (
          <span id="quick-capture-help" className="quick-capture-help">
            Enter saves a note. Shift+Enter adds a line.
          </span>
        )}
        <span role="status">{error || (saved && `Saved “${saved.note.title}” to ${saved.boardName}.`)}</span>
        {saved && (
          <button className="text-button" type="button" onClick={() => onOpen(saved.note)}>
            Open
          </button>
        )}
      </div>
    </form>
  )
}
