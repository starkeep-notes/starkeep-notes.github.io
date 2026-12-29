import type { BoardSettingsState } from './useBoardSettings'

export function BoardSettings({ settings, canDelete }: { settings: BoardSettingsState; canDelete: boolean }) {
  const creating = settings.mode === 'create'
  return (
    <section
      id="board-settings"
      className="board-settings"
      role="region"
      aria-labelledby="board-settings-title"
    >
      <div>
        <p className="eyebrow">Board settings</p>
        <h2 id="board-settings-title">
          {creating ? 'Create board' : `Manage ${settings.activeBoard?.name ?? 'board'}`}
        </h2>
      </div>
      <label>
        Board name
        <input
          autoFocus
          value={settings.name}
          onChange={(event) => settings.setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && creating) {
              event.preventDefault()
              void settings.createBoard()
            }
          }}
        />
      </label>
      <div className="board-settings-actions">
        {creating ? (
          <button className="text-button" type="button" onClick={() => void settings.createBoard()}>
            Create board
          </button>
        ) : (
          <>
            <button className="text-button" type="button" onClick={() => void settings.renameBoard()}>
              Save name
            </button>
            <button
              className="text-button danger"
              type="button"
              onClick={() => void settings.deleteBoard()}
              disabled={!canDelete}
            >
              Delete board
            </button>
          </>
        )}
        <button className="text-button" type="button" onClick={settings.close}>
          Close
        </button>
      </div>
      <p className="board-settings-help">
        {creating
          ? 'Name a new board. It will be stored only in this browser.'
          : 'Select the active board again, double-click a board name, or use this keyboard-accessible panel to manage it. Deleting moves its cards to another board.'}
      </p>
      {settings.status && (
        <p role="status" className="board-settings-status">
          {settings.status}
        </p>
      )}
    </section>
  )
}
