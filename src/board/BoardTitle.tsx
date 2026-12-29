import { useState } from 'react'
import type { Board } from '../data/types'
import { ActionMenu, type ActionMenuSection } from './ActionMenu'
import { EditableName } from './EditableName'

/** The active board's name as the page title, and the menu that switches, adds and deletes boards. */
export function BoardTitle({
  board,
  boards,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
}: {
  board: Board
  boards: Board[]
  onSwitch: (board: Board) => void
  onCreate: (name: string) => void
  onRename: (name: string) => void
  onDelete: () => void
}) {
  const [editing, setEditing] = useState<'rename' | 'create' | null>(null)
  const creating = editing === 'create'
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
  return (
    <div className="board-title">
      <h1>
        <EditableName
          name={creating ? '' : board.name}
          kind="board"
          editing={editing !== null}
          placeholder={creating ? 'New board name' : undefined}
          onEditingChange={(next) => setEditing(next ? 'rename' : null)}
          onSave={creating ? onCreate : onRename}
        />
      </h1>
      <ActionMenu label="Boards" trigger="▾" sections={sections} />
    </div>
  )
}
