import type { ReactNode } from 'react'

export function BoardHeader({
  title,
  query,
  onQueryChange,
  onAddWidget,
}: {
  title: ReactNode
  query: string
  onQueryChange: (query: string) => void
  onAddWidget: () => void
}) {
  return (
    <header className="board-header">
      <div className="board-heading">
        <span className="board-star" aria-hidden="true">
          ✦
        </span>
        {title}
      </div>
      <div className="board-controls">
        <span className="board-layout-hint">Drag a card to move it, or select it for more</span>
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
        <button className="primary-button" type="button" onClick={onAddWidget}>
          ＋ Add widget
        </button>
      </div>
    </header>
  )
}
