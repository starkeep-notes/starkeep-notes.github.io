import type { ComponentProps } from 'react'
import { syntaxEditor, useLazyPart } from './lazyEditors'
import { LoadingPart } from './LoadingPart'

type Props = ComponentProps<(typeof import('./SyntaxEditorPanel'))['SyntaxEditorPanel']>

/** The syntax view of a widget, which has a download of its own. */
export function LazySyntaxEditor(props: Props) {
  const { part, failed, retry } = useLazyPart(syntaxEditor)
  if (part) return <part.SyntaxEditorPanel {...props} />
  return <LoadingPart name="The syntax editor" failed={failed} onRetry={retry} />
}
