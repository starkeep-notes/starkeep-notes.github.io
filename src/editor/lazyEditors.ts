import { useCallback, useEffect, useState } from 'react'

/** A part of the app in a file of its own, which is downloaded once, when it is first needed. */
export function lazyPart<Module>(load: () => Promise<Module>) {
  let loaded: Module | undefined
  let loading: Promise<Module> | undefined
  return {
    /** The part, if it is already here. */
    current: () => loaded,
    load: () =>
      (loading ??= load().then(
        (part) => (loaded = part),
        (error: unknown) => {
          // Forgotten, so that it can be tried again.
          loading = undefined
          throw error
        },
      )),
  }
}

export const noteEditor = lazyPart(() => import('./NoteEditor'))
/** Separate, because only the syntax view of a widget needs it and it is as large as the rest. */
export const syntaxEditor = lazyPart(() => import('./SyntaxEditorPanel'))

/** The part once it is here; a part that already is comes at once, without a moment of waiting. */
export function useLazyPart<Module>(lazy: ReturnType<typeof lazyPart<Module>>) {
  const [part, setPart] = useState(() => lazy.current())
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => {
    lazy.load().then(
      (module) => setPart(() => module),
      () => setFailed(true),
    )
  }, [lazy])
  useEffect(() => {
    if (!part) load()
  }, [part, load])
  const retry = () => {
    setFailed(false)
    load()
  }
  return { part, failed, retry }
}

/** Gets the editors ready while nothing else is going on, so that opening a note does not have to wait. */
export async function loadEditorsInBackground() {
  // The page asks for its fonts once it is drawn. They come first, or they would share the connection.
  await new Promise((resolve) => setTimeout(resolve, 300))
  await document.fonts.ready
  try {
    await noteEditor.load()
    await syntaxEditor.load()
  } catch {
    // Opening a note tries again, and says so when it fails.
  }
}
