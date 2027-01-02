import { useLayoutEffect, useRef } from 'react'

/** A name that turns into a text field when clicked. Enter or clicking away saves, and Escape cancels. */
export function EditableName({
  name,
  kind,
  editing,
  placeholder,
  onEditingChange,
  onSave,
}: {
  name: string
  kind: 'board' | 'group'
  editing: boolean
  placeholder?: string
  /** `byKey` is true when Enter or Escape ended it, so the focus should stay here. */
  onEditingChange: (editing: boolean, byKey?: boolean) => void
  /** Called with a trimmed name, and only when it is new and not empty. */
  onSave: (name: string) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const returnFocus = useRef(false)
  // Removing the field can send it a blur as well, which must not save again or undo a cancel.
  const finished = useRef(false)
  useLayoutEffect(() => {
    if (editing) {
      finished.current = false
      inputRef.current?.focus()
      inputRef.current?.select()
    } else if (returnFocus.current) buttonRef.current?.focus()
    returnFocus.current = false
  }, [editing])
  const finish = (save: boolean, byKey: boolean) => {
    if (finished.current) return
    finished.current = true
    returnFocus.current = byKey
    const next = inputRef.current?.value.trim()
    onEditingChange(false, byKey)
    if (save && next && next !== name) onSave(next)
  }
  if (editing)
    return (
      <input
        ref={inputRef}
        className="editable-name-field"
        aria-label={`${kind === 'board' ? 'Board' : 'Group'} name`}
        defaultValue={name}
        placeholder={placeholder}
        maxLength={80}
        onBlur={() => finish(true, false)}
        onKeyDown={(event) => {
          // The board has its own Escape, which would clear the selection.
          event.stopPropagation()
          if (event.nativeEvent.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return
          event.preventDefault()
          finish(event.key === 'Enter', true)
        }}
      />
    )
  return (
    <button
      ref={buttonRef}
      type="button"
      className="editable-name"
      title={`Rename ${kind}`}
      onClick={() => onEditingChange(true)}
    >
      {name}
    </button>
  )
}
