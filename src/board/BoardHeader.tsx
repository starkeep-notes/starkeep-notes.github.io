import { useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

type SearchProps = {
  query: string
  onQueryChange: (query: string) => void
}

export function BoardHeader({
  phone,
  title,
  query,
  onQueryChange,
  onAddWidget,
}: SearchProps & {
  phone: boolean
  title: ReactNode
  onAddWidget: () => void
}) {
  if (phone) return <PhoneHeader title={title} query={query} onQueryChange={onQueryChange} />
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

/** One row that stays in view: the board's name, or the search while it is in use. */
function PhoneHeader({ title, query, onQueryChange }: SearchProps & { title: ReactNode }) {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  // Rendered at once, because phones only bring up the keyboard for a focus during the tap itself.
  const openSearch = () => {
    flushSync(() => setOpen(true))
    inputRef.current?.focus()
  }
  const cancel = () => {
    flushSync(() => {
      setOpen(false)
      onQueryChange('')
    })
    buttonRef.current?.focus()
  }
  // A search that hides cards always shows, also when coming back to the board.
  if (open || query)
    return (
      <header className="phone-board-header">
        <input
          ref={inputRef}
          type="search"
          data-page-search
          aria-label="Search board cards"
          placeholder="Search cards"
          enterKeyHint="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter') event.currentTarget.blur()
            if (event.key !== 'Escape') return
            event.preventDefault()
            cancel()
          }}
        />
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </header>
    )
  return (
    <header className="phone-board-header">
      {title}
      <button
        ref={buttonRef}
        type="button"
        className="phone-search-button"
        aria-label="Search board cards"
        data-open-page-search
        onClick={openSearch}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="9" cy="9" r="5.5" />
          <path d="m13 13 4 4" />
        </svg>
      </button>
    </header>
  )
}
