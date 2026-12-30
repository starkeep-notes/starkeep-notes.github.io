import { Link, useLocation } from 'react-router-dom'
import { isPageOpen, morePages } from './navigation'
import { Sheet } from './Sheet'
import { themeLabels, themes, type Theme } from './themes'

/** The pages without a place in the bottom bar, and the theme. */
export function MoreSheet({
  theme,
  setTheme,
  onClose,
}: {
  theme: Theme
  setTheme: (theme: Theme) => void
  onClose: () => void
}) {
  const { pathname } = useLocation()
  return (
    <Sheet title="More" onClose={onClose}>
      <nav aria-label="More pages">
        {morePages.map((page) => (
          <Link
            key={page.path}
            to={page.path}
            className="sheet-row"
            aria-current={isPageOpen(page.path, pathname) ? 'page' : undefined}
            onClick={onClose}
          >
            <span className="sheet-icon" aria-hidden="true">
              {page.icon}
            </span>
            {page.label}
          </Link>
        ))}
      </nav>
      <fieldset className="sheet-themes">
        <legend>Theme</legend>
        {themes.map((item) => (
          <label key={item}>
            <input
              type="radio"
              name="theme"
              value={item}
              checked={item === theme}
              onChange={() => setTheme(item)}
            />
            {themeLabels[item]}
          </label>
        ))}
      </fieldset>
      <p className="sheet-note">Your notes are saved on this device.</p>
    </Sheet>
  )
}
