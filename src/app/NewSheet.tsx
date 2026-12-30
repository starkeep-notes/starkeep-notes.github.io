import { useState, type FormEvent } from 'react'
import { ignoreSecondClick } from '../board/ignoreSecondClick'
import type { CreateRequest } from '../notebook/useCreateNote'
import { Sheet } from './Sheet'

function Choice({
  icon,
  name,
  about,
  onClick,
}: {
  icon: string
  name: string
  about: string
  onClick: () => void
}) {
  return (
    <button type="button" className="sheet-row" onClick={onClick}>
      <span className="sheet-icon" aria-hidden="true">
        {icon}
      </span>
      <span>
        {name}
        <small>{about}</small>
      </span>
    </button>
  )
}

/** What the New button in the bottom bar can make. */
export function NewSheet({
  boardName,
  onBoard,
  onCreate,
  onClose,
}: {
  boardName?: string
  /** False on the other pages, where a new note does not go on the board. */
  onBoard: boolean
  onCreate: (request: CreateRequest) => void
  onClose: () => void
}) {
  const [namingGroup, setNamingGroup] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const board = boardName ?? 'your board'
  const choose = (request: CreateRequest) => {
    ignoreSecondClick()
    onClose()
    onCreate(request)
  }
  const addGroup = (event: FormEvent) => {
    event.preventDefault()
    if (name.trim()) choose({ kind: 'group', name: name.trim() })
    else setError('Enter a group name.')
  }
  return (
    <Sheet title={onBoard ? `Add to ${board}` : 'Add to your notebook'} onClose={onClose}>
      {namingGroup ? (
        <form className="sheet-form" onSubmit={addGroup}>
          <label>
            Group name
            <input
              autoFocus
              maxLength={80}
              enterKeyHint="done"
              value={name}
              aria-describedby="new-group-error"
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <button type="submit" className="primary-button">
            Add group
          </button>
          <p id="new-group-error" role="status">
            {error}
          </p>
        </form>
      ) : (
        <>
          <Choice icon="✎" name="Note" about="Opens an empty note" onClick={() => choose({ kind: 'note' })} />
          <Choice
            icon="✦"
            name="Widget"
            about={onBoard ? 'Pick one from the gallery' : `Pick one from the gallery for ${board}`}
            onClick={() => choose({ kind: 'widget' })}
          />
          {onBoard && (
            <Choice
              icon="▢"
              name="Group"
              about="A named place for cards that belong together"
              onClick={() => setNamingGroup(true)}
            />
          )}
        </>
      )}
    </Sheet>
  )
}
