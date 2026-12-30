import { useLayoutEffect, useRef, useState } from 'react'
import type { Board } from '../data/types'
import { ActionMenu, type ActionMenuSection } from './ActionMenu'
import { EditableName } from './EditableName'

/**
 * The active board's name as the page title, and the menu that switches, adds and deletes boards. On phones
 * the name itself opens the menu.
 */
export function BoardTitle({
  board,
  phone,
  boards,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
}: {
  board: Board
  phone: boolean
  boards: Board[]
  onSwitch: (board: Board) => void
  onCreate: (name: string) => void
  onRename: (name: string) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState<'rename' | 'create' | null>(null)
  const creating = editing === 'create'
  const titleRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef(false)
  // The menu button makes room for the field on phones, so it is a new one that comes back.
  useLayoutEffect(() => {
    if (!editing && returnFocus.current) titleRef.current?.querySelector('button')?.focus()
    returnFocus.current = false
  }, [editing])
  const sections: ActionMenuSection[] = [
    {
      id: 'boards',
      label: 'Boards',
      items: boards.map((item) => ({
        id: item.id,
        label: item.name,
        checked: item.id === board.id,
        run: () => {
          if (item.id !== board.id) onSwitch(item)
        },
      })),
    },
    {
      id: 'actions',
      items: [
        { id: 'new', label: 'New board', run: () => setEditing('create') },
        { id: 'rename', label: 'Rename', run: () => setEditing('rename') },
        // The last board stays, because its cards would have nowhere to go.
        ...(boards.length > 1 ? [{ id: 'delete', label: 'Delete board', danger: true, run: onDelete }] : []),
      ],
    },
  ]
  if (phone && !editing)
    return (
      <div className="board-title" ref={titleRef}>
        <ActionMenu
          heading
          label="Boards"
          trigger={
            <>
              <span className="board-title-name">{board.name}</span>
              <span aria-hidden="true">▾</span>
            </>
          }
          sections={sections}
        />
      </div>
    )
  return (
    <div className="board-title" ref={titleRef}>
      <h1>
        <EditableName
          name={creating ? '' : board.name}
          kind="board"
          editing={editing !== null}
          placeholder={creating ? 'New board name' : undefined}
          onEditingChange={(next, byKey) => {
            returnFocus.current = phone && Boolean(byKey)
            setEditing(next ? 'rename' : null)
          }}
          onSave={creating ? onCreate : onRename}
        />
      </h1>
      {!phone && <ActionMenu label="Boards" trigger="▾" sections={sections} />}
    </div>
  )
}
