import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { parseWidgetDocument, serializeWidgetDocument } from '../document/widgetDocument'
import { documentToTiptap, tiptapToDocument } from './widgetDocumentAdapter'
import { FlatListItem } from './flatListItem'
import { BlockControls } from './blockControls'
import { metricSource, progressSource, tokenSource } from './blockSource'
import { FormatToolbar } from './FormatToolbar'
import type { EmbeddedImage } from './imageSearch'
import {
  WidgetCountdown,
  WidgetCounter,
  WidgetImage,
  WidgetLifeAdaptation,
  WidgetMetric,
  WidgetPick,
  WidgetProgress,
  WidgetStocks,
  WidgetToken,
} from './widgetNodes'

export type WidgetBlockSelection = {
  type:
    | 'heading'
    | 'paragraph'
    | 'widgetMetric'
    | 'widgetProgress'
    | 'widgetImage'
    | 'widgetCounter'
    | 'widgetCountdown'
    | 'widgetLifeAdaptation'
    | 'widgetPick'
    | 'widgetStocks'
  attrs: Record<string, unknown>
}
export type WidgetVisualEditorHandle = {
  setValue: (value: string) => void
  insertToken: (key: string) => void
  insertBlock: (type: 'heading' | 'metric' | 'progress') => void
  insertImage: (image: EmbeddedImage) => void
  updateSelectedBlock: (attrs: Record<string, unknown>) => void
}
type Props = {
  value: string
  onChange: (value: string) => void
  onSelectionChange?: (selection: WidgetBlockSelection | null) => void
}

/** The height of the rows pinned to the top of the editor window; editor.css has the same number. */
const PINNED_ROWS = 112

export const WidgetVisualEditor = forwardRef<WidgetVisualEditorHandle, Props>(function WidgetVisualEditor(
  { value, onChange, onSelectionChange },
  ref,
) {
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const [selectionVersion, setSelectionVersion] = useState(0)
  // Until someone picks a block, Delete would silently act on the first one.
  const [blockPicked, setBlockPicked] = useState(false)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])
  const reportSelection = (current: Editor) => {
    setSelectionVersion((version) => version + 1)
    const selection = current.state.selection
    const node = ('node' in selection && selection.node ? selection.node : selection.$from.parent) as {
      type: { name: string }
      attrs: Record<string, unknown>
    }
    const supported = [
      'heading',
      'paragraph',
      'widgetMetric',
      'widgetProgress',
      'widgetImage',
      'widgetCounter',
      'widgetCountdown',
      'widgetLifeAdaptation',
      'widgetPick',
      'widgetStocks',
    ].includes(node.type.name)
    onSelectionChange?.(
      supported ? { type: node.type.name as WidgetBlockSelection['type'], attrs: { ...node.attrs } } : null,
    )
  }
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ blockquote: false, codeBlock: false, horizontalRule: false, listItem: false }),
      FlatListItem,
      BlockControls,
      WidgetToken,
      WidgetMetric,
      WidgetProgress,
      WidgetImage,
      WidgetCounter,
      WidgetCountdown,
      WidgetLifeAdaptation,
      WidgetPick,
      WidgetStocks,
    ],
    content: documentToTiptap(parseWidgetDocument(value)),
    onUpdate: ({ editor: current }) => {
      const next = serializeWidgetDocument(tiptapToDocument(current.getJSON()))
      if (next !== valueRef.current) {
        valueRef.current = next
        onChangeRef.current(next)
      }
      // The selection can stay put while the selected block's own values change.
      reportSelection(current)
    },
    onFocus: () => setBlockPicked(true),
    onSelectionUpdate: ({ editor: current }) => {
      reportSelection(current)
    },
    editorProps: {
      attributes: { class: 'widget-tiptap-content', 'aria-label': 'Your text' },
      // ProseMirror would claim every Escape, though it does nothing with it, and the editor would not close.
      handleDOMEvents: { keydown: (_, event) => event.key === 'Escape' },
      // Keeps the line being typed from scrolling under the editor's pinned top rows.
      scrollThreshold: { top: PINNED_ROWS, bottom: 0, left: 0, right: 0 },
      scrollMargin: { top: PINNED_ROWS, bottom: 5, left: 5, right: 5 },
    },
  })
  useEffect(() => {
    if (editor && value !== valueRef.current) {
      valueRef.current = value
      editor.commands.setContent(documentToTiptap(parseWidgetDocument(value)), { emitUpdate: false })
      setBlockPicked(false)
    }
  }, [editor, value])
  useImperativeHandle(
    ref,
    () => ({
      setValue: (next) => {
        valueRef.current = next
        editor?.commands.setContent(documentToTiptap(parseWidgetDocument(next)), { emitUpdate: false })
        setBlockPicked(false)
      },
      insertToken: (key) => {
        if (!editor) return
        editor
          .chain()
          .focus()
          .insertContent({ type: 'widgetToken', attrs: { key, source: tokenSource(key) } })
          .run()
      },
      insertBlock: (type) => {
        if (!editor) return
        const content =
          type === 'heading'
            ? { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'New heading' }] }
            : type === 'metric'
              ? {
                  type: 'widgetMetric',
                  attrs: { label: 'Metric', value: '0', source: metricSource('Metric', '0') },
                }
              : {
                  type: 'widgetProgress',
                  attrs: {
                    label: 'Progress',
                    value: '0',
                    maximum: '100',
                    source: progressSource('Progress', '0', '100'),
                  },
                }
        editor.chain().focus().insertContent(content).run()
      },
      insertImage: (image) => {
        if (!editor) return
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'widgetImage',
            attrs: {
              src: image.dataUrl,
              alt: image.alt,
              title: image.title,
              pageUrl: image.pageUrl,
              creator: image.creator,
              creatorUrl: image.creatorUrl,
              license: image.license,
              licenseUrl: image.licenseUrl,
            },
          })
          .run()
      },
      updateSelectedBlock: (attrs) => {
        if (!editor) return
        const selection = editor.state.selection
        if ('node' in selection && selection.node)
          editor.commands.updateAttributes((selection.node as { type: { name: string } }).type.name, attrs)
        else if (selection.$from.parent.type.name === 'heading')
          editor.commands.updateAttributes('heading', attrs)
      },
    }),
    [editor],
  )
  const selectBlockAround = (target: EventTarget) => {
    if (!editor || !(target instanceof HTMLElement)) return
    editor.state.doc.forEach((node, offset) => {
      if (!node.isAtom || !editor.view.nodeDOM(offset)?.contains(target)) return
      setBlockPicked(true)
      editor.commands.setNodeSelection(offset)
    })
  }
  return (
    <div className="builder-text">
      <FormatToolbar editor={editor} blockPicked={blockPicked} selectionVersion={selectionVersion} />
      {/* Fields inside a block do not move the editor's own selection, so follow them here. */}
      <div
        onFocus={(event) => selectBlockAround(event.target)}
        onClick={(event) => selectBlockAround(event.target)}
        onChange={(event) => selectBlockAround(event.target)}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  )
})
