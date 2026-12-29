import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

export type ActionMenuItem = {
  id: string
  label: string
  checked?: boolean
  danger?: boolean
  run: () => void
}
export type ActionMenuSection = {
  id: string
  label?: string
  /** Shows the choices side by side. */
  inline?: boolean
  items: ActionMenuItem[]
}

const EDGE = 8

/** A button and its menu. Sections with a label offer one choice each, such as the card's group. */
export function ActionMenu({
  label,
  title = label,
  trigger,
  sections,
}: {
  label: string
  /** The button's tooltip, when the label is too long for one. */
  title?: string
  trigger: string
  sections: ActionMenuSection[]
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuItems = () => [...(menuRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])]
  const close = () => {
    setOpen(false)
    triggerRef.current?.focus()
  }
  useLayoutEffect(() => {
    if (!open || !menuRef.current || !triggerRef.current) return
    placeMenu(menuRef.current, triggerRef.current)
    menuRef.current.querySelector<HTMLElement>('[data-menu-item]')?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (!open) return
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer, true)
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer, true)
  }, [open])
  const onKeyDown = (event: KeyboardEvent) => {
    if (!open) return
    // The board must not see these keys: Escape would clear the selection and arrows would move the card.
    event.stopPropagation()
    if (event.key === 'Tab') return close()
    if (event.key === 'Escape') {
      event.preventDefault()
      return close()
    }
    const items = menuItems()
    const index = items.indexOf(document.activeElement as HTMLElement)
    let next = -1
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % items.length
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
      next = (index <= 0 ? items.length : index) - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    else if (
      event.key.length === 1 &&
      event.key !== ' ' &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const letter = event.key.toLowerCase()
      const ordered = [...items.slice(index + 1), ...items.slice(0, index + 1)]
      const match = ordered.find((item) => item.textContent?.trim().toLowerCase().startsWith(letter))
      if (match) next = items.indexOf(match)
    }
    if (next < 0) return
    event.preventDefault()
    items[next]?.focus()
  }
  return (
    <div className="action-menu" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        title={title}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        {trigger}
      </button>
      {open && (
        <div ref={menuRef} id={id} className="action-menu-list" role="menu" aria-label={label}>
          {sections.map((section) => (
            <div
              key={section.id}
              className={`action-menu-section ${section.inline ? 'is-inline' : ''}`}
              role="group"
              aria-label={section.label}
            >
              {section.label && (
                <span className="action-menu-heading" aria-hidden="true">
                  {section.label}
                </span>
              )}
              {section.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-menu-item
                  className={item.danger ? 'danger' : undefined}
                  role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
                  aria-checked={item.checked}
                  tabIndex={-1}
                  onClick={() => {
                    close()
                    item.run()
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Opens towards the side with more room and keeps the menu inside the window. */
function placeMenu(menu: HTMLElement, trigger: HTMLElement) {
  const button = trigger.getBoundingClientRect()
  const below = window.innerHeight - button.bottom - EDGE * 2
  const above = button.top - EDGE * 2
  const opensDown = below >= Math.min(menu.offsetHeight, above)
  menu.style.maxHeight = `${opensDown ? below : above}px`
  menu.style.top = opensDown ? 'calc(100% + 6px)' : 'auto'
  menu.style.bottom = opensDown ? 'auto' : 'calc(100% + 6px)'
  const left = Math.max(EDGE, Math.min(button.left, window.innerWidth - menu.offsetWidth - EDGE))
  menu.style.left = `${left - button.left}px`
}
