import { useCallback, useEffect, useMemo, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { CollectionsPage } from '../pages/CollectionsPage'
import { CommandMenu, type Command } from './CommandMenu'
import { database } from '../data/db'
import { NotebookPage } from '../notebook/NotebookPage'
import { PortabilityPage } from '../pages/PortabilityPage'
import { isBusy, shortcutFor } from './shortcuts'
import { setActiveBoardId, useActiveBoardId } from '../notebook/activeBoard'
import type { CreateRequest } from '../notebook/useCreateNote'
import { WidgetsPage } from '../pages/WidgetsPage'
import type { Board } from '../data/types'

const navigation = [
  { label: 'Board', path: '/', icon: '▤' },
  { label: 'All notes', path: '/notes', icon: '☰' },
  { label: 'Widgets', path: '/widgets', icon: '✦' },
  { label: 'Collections', path: '/collections', icon: '▦' },
  { label: 'Web references', path: '/references', icon: '↗' },
  { label: 'Trash', path: '/trash', icon: '♻' },
  { label: 'Backup & recovery', path: '/backup', icon: '⇅' },
]
const themes = ['sticker', 'quiet', 'dark', 'sealed-desk', 'tailored'] as const
type Theme = (typeof themes)[number]
const themeLabels: Record<Theme, string> = {
  sticker: 'Sticker',
  quiet: 'Quiet minimal',
  dark: 'Dark ink',
  'sealed-desk': 'Sealed desk',
  tailored: 'Tailored',
}

function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <section className="page">
      <p className="eyebrow">Notebook</p>
      <h1>{title}</h1>
      <p className="muted">{description}</p>
    </section>
  )
}

function NotebookShell({ theme, setTheme }: { theme: Theme; setTheme: (theme: Theme) => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [createRequest, setCreateRequest] = useState<CreateRequest | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [boards, setBoards] = useState<Board[]>([])
  const activeBoardId = useActiveBoardId()
  const [sidebarExpanded, setSidebarExpanded] = useState(
    () => localStorage.getItem('starkeep-sidebar-expanded') === 'true',
  )
  const onCreateHandled = useCallback(() => setCreateRequest(null), [])
  const onBoard = location.pathname === '/' || location.pathname.startsWith('/board')
  const create = useCallback(
    (asWidget: boolean) => {
      // The widget gallery opens on the board itself, not over an open card.
      if (asWidget && !['/', '/board'].includes(location.pathname)) navigate('/')
      else if (!asWidget && !onBoard) navigate('/notes')
      setCreateRequest({ asWidget })
    },
    [navigate, onBoard, location.pathname],
  )
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const openCard = useCallback((id: string) => navigate(`/board/notes/${id}`), [navigate])
  const commands = useMemo<Command[]>(
    () => [
      { id: 'new-note', group: 'Create', label: 'New note', hint: 'N', run: () => create(false) },
      { id: 'new-widget', group: 'Create', label: 'New widget', hint: 'W', run: () => create(true) },
      ...boards.map((board) => ({
        id: `board-${board.id}`,
        group: 'Boards',
        label: board.name,
        hint: board.id === activeBoardId ? 'Current' : undefined,
        run: () => {
          setActiveBoardId(board.id)
          void navigate('/')
        },
      })),
      ...navigation.map((item) => ({
        id: `go-${item.path}`,
        group: 'Go to',
        label: item.label,
        run: () => void navigate(item.path),
      })),
      ...themes.map((item) => ({
        id: `theme-${item}`,
        group: 'Theme',
        label: themeLabels[item],
        hint: item === theme ? 'Current' : undefined,
        run: () => setTheme(item),
      })),
    ],
    [create, navigate, boards, activeBoardId, theme, setTheme],
  )
  useEffect(() => {
    if (menuOpen) void database.boards.toCollection().sortBy('createdAt').then(setBoards)
  }, [menuOpen])
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = shortcutFor(event, isBusy(event.target))
      if (!action) return
      event.preventDefault()
      if (action === 'menu') setMenuOpen((open) => !open)
      else if (action === 'search') {
        const pageSearch = document.querySelector<HTMLInputElement>('[data-page-search]')
        if (pageSearch) pageSearch.focus()
        else setMenuOpen(true)
      } else create(action === 'newWidget')
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [create])
  useEffect(() => {
    localStorage.setItem('starkeep-sidebar-expanded', String(sidebarExpanded))
  }, [sidebarExpanded])
  const boardPage = (
    <NotebookPage view="board" createRequest={createRequest} onCreateHandled={onCreateHandled} />
  )
  const notesPage = (
    <NotebookPage view="notes" createRequest={createRequest} onCreateHandled={onCreateHandled} />
  )
  return (
    <div className={`app-shell theme-${theme} ${sidebarExpanded ? 'sidebar-expanded' : ''}`}>
      {menuOpen && <CommandMenu commands={commands} onOpenCard={openCard} onClose={closeMenu} />}
      <aside className="sidebar">
        <div className="brand" aria-label="Starkeep">
          <span className="brand-mark">✦</span>
          <span className="brand-name">starkeep</span>
        </div>
        <button
          className="sidebar-toggle"
          type="button"
          aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={sidebarExpanded}
          title={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          onClick={() => setSidebarExpanded((value) => !value)}
        >
          <span aria-hidden="true">{sidebarExpanded ? '«' : '»'}</span>
          <span className="toggle-label">{sidebarExpanded ? 'Collapse' : 'Expand'}</span>
        </button>
        <button
          className="rail-new"
          type="button"
          aria-label="New note"
          title="New note (N)"
          onClick={() => create(false)}
        >
          ＋
        </button>
        <button
          className="rail-search"
          type="button"
          aria-label="Search and commands"
          title="Search and commands (Ctrl+K)"
          onClick={() => setMenuOpen(true)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
          <span className="nav-label">Search</span>
        </button>
        <nav className="sidebar-nav-primary" aria-label="Primary navigation">
          {navigation.slice(0, 4).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              aria-label={item.label}
              title={item.label}
              className={({ isActive }) =>
                isActive || (item.path === '/' && location.pathname === '/board') ? 'active' : ''
              }
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <nav className="sidebar-nav-secondary" aria-label="Utility navigation">
          {navigation.slice(4).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end
              aria-label={item.label}
              title={item.label}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <label className="theme-switcher">
          <span className="theme-icon" aria-hidden="true">
            ◐
          </span>
          <span className="theme-label">Theme</span>
          <select
            aria-label="Choose visual theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value as Theme)}
          >
            {themes.map((item) => (
              <option key={item} value={item}>
                {themeLabels[item]}
              </option>
            ))}
          </select>
        </label>
        <div className="sidebar-footer">
          <span className="status-dot" /> <span>Saved on this device</span>
        </div>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={boardPage} />
          <Route path="/notes" element={notesPage} />
          <Route path="/notes/:noteId" element={notesPage} />
          <Route path="/widgets" element={<WidgetsPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/backup" element={<PortabilityPage />} />
          <Route
            path="/references"
            element={
              <PlaceholderPage
                title="Web references"
                description="Browse notes that connect back to pages across the web."
              />
            }
          />
          <Route path="/board" element={boardPage} />
          <Route path="/board/notes/:noteId" element={boardPage} />
          <Route path="/trash" element={<NotebookPage view="trash" />} />
          <Route path="/trash/notes/:noteId" element={<NotebookPage view="trash" />} />
        </Routes>
      </main>
    </div>
  )
}
function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('starkeep-theme')
    return stored === 'workspace' ? 'sticker' : (themes.find((item) => item === stored) ?? 'sticker')
  })
  const [storageState, setStorageState] = useState<'opening' | 'ready' | 'error'>('opening')
  const [storageError, setStorageError] = useState('')

  const openDatabase = () => {
    setStorageState('opening')
    setStorageError('')
    void database
      .open()
      .then(() => setStorageState('ready'))
      .catch((error: unknown) => {
        setStorageState('error')
        setStorageError(error instanceof Error ? error.message : 'The browser could not open local storage.')
      })
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('starkeep-theme', theme)
  }, [theme])

  useEffect(() => {
    void database
      .open()
      .then(() => setStorageState('ready'))
      .catch((error: unknown) => {
        setStorageState('error')
        setStorageError(error instanceof Error ? error.message : 'The browser could not open local storage.')
      })
  }, [])

  if (storageState === 'opening')
    return (
      <main className="app-state" aria-live="polite">
        <span className="status-dot" />
        <p>Opening your local notebook…</p>
      </main>
    )
  if (storageState === 'error')
    return (
      <main className="app-state app-state-error" role="alert">
        <span className="empty-icon">!</span>
        <h1>Storage unavailable</h1>
        <p>Starkeep could not open its local notebook. Your existing data has not been changed.</p>
        <small>{storageError}</small>
        <button className="primary-button" type="button" onClick={openDatabase}>
          Try again
        </button>
      </main>
    )

  return (
    <HashRouter>
      <NotebookShell theme={theme} setTheme={setTheme} />
    </HashRouter>
  )
}
export default App
