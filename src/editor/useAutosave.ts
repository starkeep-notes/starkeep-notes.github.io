import { useEffect, useRef, useState } from 'react'
import { draftPatch, type NoteDraft } from './editorDraft'
import type { Note } from '../data/types'
import { notesRepository } from '../data/notesRepository'

/** `readDraft` runs when a queued save starts, so it has to read the current values from refs. */
export function useAutosave(note: Note, onSaved: (note: Note) => void, readDraft: () => NoteDraft) {
  const noteRef = useRef(note)
  const onSavedRef = useRef(onSaved)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve())
  const revisionRef = useRef(0)
  const queuedRef = useRef(0)
  const mountedRef = useRef(true)
  const [saveState, setSaveState] = useState('Saved locally')

  function queueSave() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = undefined
    }
    const revision = revisionRef.current
    if (queuedRef.current === revision) return
    queuedRef.current = revision
    if (mountedRef.current) setSaveState('Saving…')
    saveQueueRef.current = saveQueueRef.current.then(async () => {
      // Skip superseded requests; a debounce or newer queued write owns that draft.
      if (revision !== revisionRef.current) return
      const savingRevision = revision
      const patch = draftPatch(noteRef.current, readDraft(), Date.now())
      try {
        const updated = await notesRepository.update(noteRef.current.id, patch)
        noteRef.current = updated
        onSavedRef.current(updated)
        if (mountedRef.current)
          setSaveState(
            savingRevision === revisionRef.current
              ? 'Saved locally'
              : queuedRef.current === revisionRef.current
                ? 'Saving…'
                : 'Unsaved changes',
          )
      } catch {
        if (mountedRef.current && savingRevision === revisionRef.current)
          setSaveState('Save failed — retrying on next change')
      }
    })
  }
  const queueSaveRef = useRef(queueSave)
  useEffect(() => {
    queueSaveRef.current = queueSave
  })
  function changed(immediate = false) {
    revisionRef.current++
    setSaveState('Unsaved changes')
    if (immediate) queueSave()
    else {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => queueSaveRef.current(), 500)
    }
  }

  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current) queueSaveRef.current()
    }
  }, [])

  return { saveState, queueSave, changed }
}
