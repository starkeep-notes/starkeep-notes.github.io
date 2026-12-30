import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { shortcutFor } from './shortcuts'

/** A dialog that comes up from the bottom of a phone. Escape, Close and a tap outside close it. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    dialog?.querySelector<HTMLElement>('.sheet-body :is(a, button, input)')?.focus({ preventScroll: true })
    // Closing it while it is still on the page returns focus to where it was.
    return () => dialog?.close()
  }, [])
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
    } else if (shortcutFor(event.nativeEvent, true) === 'menu') return onClose()
    // The page behind has its own Escape and arrow keys.
    event.stopPropagation()
  }
  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose()
      }}
    >
      {/* Focusable, so that a tap between the choices keeps the keyboard inside the sheet. */}
      <div className="sheet-panel" tabIndex={-1}>
        <header className="sheet-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  )
}
