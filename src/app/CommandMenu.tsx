import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { plainText } from '../editor/editorDraft'
import { notesRepository } from '../data/notesRepository'
import { matchesQuery } from './shortcuts'
import type { Note } from '../data/types'

export type Command = { id: string; group: string; label: string; hint?: string; run: () => void }

const CARD_LIMIT = 8

export function CommandMenu({
  commands,
  onOpenCard,
  onClose,
}: {
  commands: Command[]
  onOpenCard: (id: string) => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const activeRef = useRef<HTMLLIElement>(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [cards, setCards] = useState<{ note: Note; text: string }[]>([])
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    // Closing it while it is still on the page returns focus to where it was.
    return () => dialog?.close()
  }, [])
  useEffect(() => {
    void notesRepository
      .list()
      .then((notes) =>
        setCards(
          notes
            .filter((note) => !note.deletedAt)
            .map((note) => ({ note, text: `${note.title} ${plainText(note.content)}` })),
        ),
      )
  }, [])
  const results = useMemo<Command[]>(
    () => [
      ...commands.filter((command) => matchesQuery(`${command.group} ${command.label}`, query)),
      ...(query.trim() ? cards.filter((card) => matchesQuery(card.text, query)) : [])
        .slice(0, CARD_LIMIT)
        .map(({ note }) => ({
          id: `card-${note.id}`,
          group: 'Cards',
          label: note.title,
          hint: note.isWidget ? 'Widget' : 'Note',
          run: () => onOpenCard(note.id),
        })),
    ],
    [commands, cards, query, onOpenCard],
  )
  const active = results[Math.min(activeIndex, results.length - 1)]
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' })
  }, [active?.id])
  const choose = (command: Command | undefined) => {
    if (!command) return
    onClose()
    command.run()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (step && results.length) {
      event.preventDefault()
      setActiveIndex((results.indexOf(active) + step + results.length) % results.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(active)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    }
    // The page behind has its own Escape and arrow keys.
    if (step || event.key === 'Escape') event.stopPropagation()
  }
  const groups = [...new Set(results.map((command) => command.group))]
  return (
    <dialog
      ref={dialogRef}
      className="command-menu"
      aria-label="Search and commands"
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="command-menu-body">
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={active && `${listId}-${active.id}`}
          aria-label="Search cards and commands"
          placeholder="Search cards and commands"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(0)
          }}
        />
        <div id={listId} className="command-menu-results" role="listbox" aria-label="Results">
          {groups.map((group) => (
            <ul key={group} role="group" aria-label={group}>
              <li className="command-menu-group" aria-hidden="true">
                {group}
              </li>
              {results
                .filter((command) => command.group === group)
                .map((command) => (
                  <li
                    key={command.id}
                    ref={command === active ? activeRef : undefined}
                    id={`${listId}-${command.id}`}
                    role="option"
                    aria-selected={command === active}
                    onMouseMove={() => setActiveIndex(results.indexOf(command))}
                    onClick={() => choose(command)}
                  >
                    <span>{command.label}</span>
                    {command.hint && <small>{command.hint}</small>}
                  </li>
                ))}
            </ul>
          ))}
        </div>
        <p className="command-menu-status" role="status">
          {results.length ? '' : 'Nothing matches. Try fewer words.'}
        </p>
      </div>
    </dialog>
  )
}
