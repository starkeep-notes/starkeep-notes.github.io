import { Link, useLocation } from 'react-router-dom'
import { barPages, isPageOpen, morePages } from './navigation'

/** The navigation on phones, in place of the sidebar. */
export function BottomBar({ onNew, onMore }: { onNew: () => void; onMore: () => void }) {
  const { pathname } = useLocation()
  const [board, notes, widgets] = barPages.map((page) => (
    <Link
      key={page.path}
      to={page.path}
      className="bar-tab"
      aria-current={isPageOpen(page.path, pathname) ? 'page' : undefined}
    >
      <span className="bar-icon" aria-hidden="true">
        {page.icon}
      </span>
      {page.path === '/notes' ? 'Notes' : page.label}
    </Link>
  ))
  const sheetButton = (label: string, icon: string, open: () => void, current = false) => (
    <button
      type="button"
      className={`bar-tab ${label === 'New' ? 'is-new' : ''}`}
      aria-haspopup="dialog"
      aria-current={current ? 'true' : undefined}
      onClick={(event) => {
        // Some browsers do not focus what is tapped, and the sheet gives the focus back to what had it.
        event.currentTarget.focus()
        open()
      }}
    >
      <span className="bar-icon" aria-hidden="true">
        {icon}
      </span>
      {label}
    </button>
  )
  return (
    <nav className="bottom-bar" aria-label="Main menu">
      {board}
      {notes}
      {sheetButton('New', '＋', onNew)}
      {widgets}
      {sheetButton(
        'More',
        '⋯',
        onMore,
        morePages.some((page) => isPageOpen(page.path, pathname)),
      )}
    </nav>
  )
}
