import { useEffect, type ComponentProps } from 'react'
import { noteEditor, useLazyPart } from './lazyEditors'
import { LoadingPart } from './LoadingPart'

type Props = ComponentProps<(typeof import('./NoteEditor'))['NoteEditor']>

/** The note editor, which is not part of the first download. */
export function LazyNoteEditor(props: Props) {
  const { part, failed, retry } = useLazyPart(noteEditor)
  const { onClose, backLabel } = props
  const waiting = !part
  useEffect(() => {
    if (!waiting) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [waiting, onClose])
  if (part) return <part.NoteEditor {...props} />
  return (
    <div className="editor-modal" role="dialog" aria-label="Edit note">
      <div className="editor-panel is-loading">
        <button type="button" className="editor-close" onClick={onClose}>
          × Close{backLabel ? <span className="sr-only"> and go back to {backLabel}</span> : null}
        </button>
        <LoadingPart name="The editor" failed={failed} onRetry={retry} />
      </div>
    </div>
  )
}
