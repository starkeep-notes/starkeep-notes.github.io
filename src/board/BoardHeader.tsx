import type { RefObject } from 'react'
import type { Board } from '../data/types'
import type { BoardSettingsState } from './useBoardSettings'

export function BoardHeader({
  boards,
  activeBoardId,
  boardsLoaded,
  query,
  onQueryChange,
  settings,
  settingsTriggerRef,
  onAddWidget,
}: {
  boards: Board[]
  activeBoardId: string
  boardsLoaded: boolean
  query: string
  onQueryChange: (query: string) => void
  settings: BoardSettingsState
  settingsTriggerRef: RefObject<HTMLButtonElement | null>
  onAddWidget: () => void
}) {
  return (
    <header className="board-header">
      <div className="board-heading" onDoubleClick={() => settings.openSettings()}>
        <span className="board-star" aria-hidden="true">
          ✦
        </span>
        <div>
          <p className="eyebrow">Your notebook · Home</p>
          <h1>Dashboard</h1>
          <p className="board-subtitle">A clear view of your notes, widgets, and next ideas.</p>
        </div>
      </div>
      <div className="board-controls">
        <label className="board-picker">
          <span className="sr-only">Active board</span>
          <select
            value={activeBoardId}
            disabled={!boardsLoaded || boards.length === 0}
            onChange={(event) => {
              const nextBoard = boards.find((item) => item.id === event.target.value)
              if (nextBoard) settings.switchBoard(nextBoard)
            }}
          >
            {boards.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="board-layout-button"
          type="button"
          disabled={!boardsLoaded}
          onClick={settings.startCreatingBoard}
        >
          ＋ New board
        </button>
        <label className="board-search">
          <span className="sr-only">Search board cards</span>
          <input
            type="search"
            data-page-search
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search cards"
          />
        </label>
        <span className="board-layout-hint">Drag a card to move it, or select it for more</span>
        <button
          ref={settingsTriggerRef}
          className="board-layout-button"
          type="button"
          aria-expanded={settings.open}
          aria-controls="board-settings"
          onClick={() => settings.openSettings()}
        >
          Manage board
        </button>
        <button className="primary-button" type="button" onClick={onAddWidget}>
          ＋ Add widget
        </button>
      </div>
    </header>
  )
}
