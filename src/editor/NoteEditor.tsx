import { useEffect, useRef, useState } from 'react'
import { plainText } from './editorDraft'
import { useAutosave } from './useAutosave'
import { InsertPanel, type InsertCategory, type TemplateOption } from './InsertPanel'
import { BlockProperties } from './BlockProperties'
import type { Board, Collection, Note } from '../data/types'
import { database } from '../data/db'
import { notesRepository } from '../data/notesRepository'
import {
  hasOwnContent,
  loadSavedTemplates,
  renderWidgetTemplate,
  createTemplateValues,
  previewContent,
  widgetPresets,
  type WidgetStyle,
} from '../document/widgetTemplates'
import { parseWidgetDocument } from '../document/widgetDocument'
import { WidgetPreview } from './WidgetPreview'
import {
  WidgetVisualEditor,
  type WidgetBlockSelection,
  type WidgetVisualEditorHandle,
} from './WidgetVisualEditor'
import { LazySyntaxEditor } from './LazySyntaxEditor'
import { validateWidgetSyntax } from './widgetSyntax'
import { ImagePicker } from './ImagePicker'
import type { EmbeddedImage } from './imageSearch'
import { usePhone } from '../app/usePhone'
import { boardCardBoardId } from '../board/boardPlacement'

type Props = {
  note: Note
  onSaved: (note: Note) => void
  onClose: () => void
  /** Moves the note to the trash, or back out of it. */
  onTrashChange: () => void
  backLabel?: string
}

export function NoteEditor({ note, onSaved, onClose, onTrashChange, backLabel = 'All notes' }: Props) {
  const phone = usePhone()
  const widgetEditorRef = useRef<WidgetVisualEditorHandle>(null)
  const titleRef = useRef(note.title)
  const collectionIdRef = useRef(note.collectionId ?? '')
  const boardIdRef = useRef(boardCardBoardId(note) ?? '')
  const modeRef = useRef(note.isWidget ?? false)
  const widgetStyleRef = useRef(note.widgetStyle ?? 'cream')
  const contentRef = useRef(note.content)
  const [title, setTitle] = useState(note.title)
  const [collectionId, setCollectionId] = useState(note.collectionId ?? '')
  const [boardId, setBoardId] = useState(boardCardBoardId(note) ?? '')
  const [boards, setBoards] = useState<Board[]>([])
  const [isWidget, setIsWidget] = useState(note.isWidget ?? false)
  const [widgetStyle, setWidgetStyle] = useState<WidgetStyle>(note.widgetStyle ?? 'cream')
  const [editorMode, setEditorMode] = useState<'builder' | 'syntax'>(() =>
    validateWidgetSyntax(plainText(note.content)).length ? 'syntax' : 'builder',
  )
  // The syntax editor is only loaded when it is first shown. It then stays, with its undo history.
  const [syntaxShown, setSyntaxShown] = useState(false)
  if (editorMode === 'syntax' && !syntaxShown) setSyntaxShown(true)
  const [savedTemplates] = useState(() => loadSavedTemplates())
  const initialWidgetText = plainText(note.content)
  const [previewText, setPreviewText] = useState(initialWidgetText)
  const previewTextRef = useRef(initialWidgetText)
  const [collections, setCollections] = useState<Collection[]>([])
  const [allNotes, setAllNotes] = useState<Note[]>([note])
  const [selectedBlock, setSelectedBlock] = useState<WidgetBlockSelection | null>(null)
  const [openInsertCategory, setOpenInsertCategory] = useState<InsertCategory | null>('elements')
  const [imagePickerOpen, setImagePickerOpen] = useState(false)

  const { saveState, queueSave, changed } = useAutosave(note, onSaved, () => ({
    title: titleRef.current,
    collectionId: collectionIdRef.current,
    boardId: boardIdRef.current || (modeRef.current ? boards[0]?.id : undefined),
    isWidget: modeRef.current,
    widgetStyle: widgetStyleRef.current,
    content: contentRef.current,
  }))

  useEffect(() => {
    void database.collections.toArray().then(setCollections)
    void database.boards.toArray().then((items) => setBoards(items.sort((a, b) => a.createdAt - b.createdAt)))
    void notesRepository.list().then(setAllNotes)
  }, [])
  const saveTitle = () => queueSave()
  // Escape does what Close does. Listening on the window runs after everything else that handles
  // Escape, so whatever was open inside the editor has already claimed it with preventDefault.
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.repeat) return
      // 229 is an input method still composing, which some browsers do not flag otherwise.
      if (event.isComposing || event.keyCode === 229) return
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])
  const changeMode = (next: boolean) => {
    if (next === modeRef.current) return
    if (next) {
      const text = plainText(contentRef.current)
      previewTextRef.current = text
      setPreviewText(text)
      if (validateWidgetSyntax(text).length) setEditorMode('syntax')
    } else contentRef.current = parseWidgetDocument(previewTextRef.current)
    modeRef.current = next
    setIsWidget(next)
    changed(true)
  }
  const changeStyle = (next: WidgetStyle) => {
    setWidgetStyle(next)
    widgetStyleRef.current = next
    changed(true)
  }
  const templateOptions: TemplateOption[] = [
    ...widgetPresets.map((item) => ({ ...item, source: 'Built-in' })),
    ...savedTemplates
      .filter((item) => !widgetPresets.some((preset) => preset.id === item.id))
      .map((item) => ({ ...item, source: 'Saved' })),
  ]
  const applyTemplate = ({ name, template, accent }: TemplateOption) => {
    if (
      hasOwnContent(previewTextRef.current, templateOptions) &&
      !window.confirm(`Replace this widget’s content with “${name}”? What you wrote will be lost.`)
    )
      return
    widgetStyleRef.current = accent
    setWidgetStyle(accent)
    commitWidgetText(template, true)
  }
  const commitWidgetText = (next: string, immediate = false) => {
    previewTextRef.current = next
    contentRef.current = parseWidgetDocument(next)
    setPreviewText(next)
    changed(immediate)
  }
  const updateSelectedBlock = (attrs: Record<string, unknown>) => {
    widgetEditorRef.current?.updateSelectedBlock(attrs)
    setSelectedBlock((current) => (current ? { ...current, attrs: { ...current.attrs, ...attrs } } : current))
  }
  const insertImage = (image: EmbeddedImage) => {
    widgetEditorRef.current?.insertImage(image)
  }

  return (
    <div
      className="editor-modal"
      role="dialog"
      // On phones the bottom bar stays in use beside it.
      aria-modal={phone ? undefined : true}
      aria-label={isWidget ? 'Edit widget' : 'Edit note'}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`editor-panel ${isWidget ? 'widget-mode' : 'note-mode'}`}>
        <div className="editor-top">
          <div className="editor-header">
            <button type="button" className="text-button editor-back" onClick={onClose}>
              ← {backLabel}
            </button>
            <span className={`editor-mode-label ${isWidget ? 'active' : ''}`}>
              {isWidget ? 'Widget' : 'Note'}
            </span>
            <span
              role="status"
              aria-live="polite"
              className={`save-state ${saveState.startsWith('Save failed') ? 'save-failed' : ''}`}
            >
              <span className="status-dot" />
              {saveState}
            </span>
            <button type="button" className="editor-close" aria-label="Close editor" onClick={onClose}>
              × Close
            </button>
          </div>
          <div className="editor-mode-row">
            <div className="editor-mode-toggle" role="group" aria-label="Content mode">
              <button type="button" className={!isWidget ? 'active' : ''} onClick={() => changeMode(false)}>
                Note
              </button>
              <button type="button" className={isWidget ? 'active' : ''} onClick={() => changeMode(true)}>
                Widget
              </button>
            </div>
            <button
              type="button"
              className={`text-button ${note.deletedAt ? '' : 'danger'}`}
              onClick={onTrashChange}
            >
              {note.deletedAt ? 'Restore' : 'Move to trash'}
            </button>
          </div>
        </div>
        <input
          className="title-input"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            titleRef.current = event.target.value
            changed()
          }}
          onBlur={saveTitle}
          aria-label={isWidget ? 'Widget title' : 'Note title'}
          placeholder={isWidget ? 'Widget name' : 'Untitled note'}
        />
        {isWidget && (
          <>
            <div className="widget-builder-toolbar">
              <span className="eyebrow">Widget editor</span>
              <button
                type="button"
                className="builder-switch"
                disabled={editorMode === 'syntax' && validateWidgetSyntax(previewText).length > 0}
                title={
                  editorMode === 'syntax' && validateWidgetSyntax(previewText).length
                    ? 'Fix syntax issues before opening the visual builder'
                    : undefined
                }
                onClick={() => setEditorMode((mode) => (mode === 'builder' ? 'syntax' : 'builder'))}
              >
                {editorMode === 'builder' ? '</> Switch to syntax editor' : '← Back to visual builder'}
              </button>
            </div>
            {editorMode === 'builder' && (
              <div className="builder-panel">
                <InsertPanel
                  openCategory={openInsertCategory}
                  onOpenCategoryChange={setOpenInsertCategory}
                  templates={templateOptions}
                  onPickTemplate={applyTemplate}
                  onInsertBlock={(type) => widgetEditorRef.current?.insertBlock(type)}
                  onInsertToken={(key) => widgetEditorRef.current?.insertToken(key)}
                  onPickImage={() => setImagePickerOpen(true)}
                />
                <div className="builder-canvas">
                  <span className="tool-label">Your text</span>
                  <WidgetVisualEditor
                    ref={widgetEditorRef}
                    value={previewText}
                    onChange={commitWidgetText}
                    onSelectionChange={setSelectedBlock}
                  />
                  <p className="builder-help">
                    Type directly in this area. Select a block to edit its properties.
                  </p>
                </div>
                <BlockProperties selectedBlock={selectedBlock} onUpdate={updateSelectedBlock} />
                <div className={`builder-live-preview preview-${widgetStyle}`}>
                  <span>LIVE PREVIEW · Updates as you type</span>
                  <WidgetPreview
                    content={previewContent(previewText)}
                    notes={allNotes}
                    onChange={(next) => commitWidgetText(next)}
                  />
                </div>
              </div>
            )}
            {syntaxShown && (
              <div className={editorMode === 'syntax' ? '' : 'builder-hidden'}>
                <LazySyntaxEditor
                  content={previewText}
                  notes={allNotes}
                  onChange={commitWidgetText}
                  widgetStyle={widgetStyle}
                />
              </div>
            )}
            <div
              className={`widget-template-picker ${editorMode === 'syntax' ? 'syntax-editor-mode builder-hidden' : 'builder-hidden'}`}
            >
              <label>
                Start from template
                <select
                  aria-label="Pick an existing widget template"
                  value=""
                  onChange={(event) => {
                    const option = templateOptions.find((item) => item.id === event.target.value)
                    if (option) applyTemplate(option)
                  }}
                >
                  <option value="">Keep current content</option>
                  {templateOptions.map((item) => (
                    <option key={`${item.source}-${item.id}`} value={item.id}>
                      {item.name} · {item.source}
                    </option>
                  ))}
                </select>
              </label>
              <div className={`widget-inline-preview preview-${widgetStyle}`} aria-label="Widget preview">
                <span>Preview</span>
                {renderWidgetTemplate(previewContent(previewText), createTemplateValues(allNotes))
                  .replace(/[*#>“”]/g, '')
                  .split('\n')
                  .filter(Boolean)
                  .slice(0, 3)
                  .map((line) => (
                    <p key={line}>{line}</p>
                  ))}
              </div>
            </div>
            <div className="widget-editor-options">
              <span>Widget style</span>
              {(['cream', 'yellow', 'blue', 'green', 'ink'] as const).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`style-dot dot-${item} ${widgetStyle === item ? 'active' : ''}`}
                  aria-label={`${item} widget style`}
                  onClick={() => changeStyle(item)}
                />
              ))}
            </div>
          </>
        )}
        {collections.length > 0 && (
          <label className="editor-collection">
            <span>Collection</span>
            <select
              value={collectionId}
              onChange={(event) => {
                setCollectionId(event.target.value)
                collectionIdRef.current = event.target.value
                changed(true)
              }}
            >
              <option value="">No collection</option>
              {collections.map((collection) => (
                <option key={collection.id} value={collection.id}>
                  {collection.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!isWidget && boards.length > 0 && (
          <label className="editor-collection">
            <span>Board</span>
            <select
              value={boardId}
              onChange={(event) => {
                setBoardId(event.target.value)
                boardIdRef.current = event.target.value
                changed(true)
              }}
            >
              <option value="">No board</option>
              {boards.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        )}{' '}
        {!isWidget && (
          <>
            <button
              type="button"
              className="note-image-picker-button"
              onClick={() => setImagePickerOpen(true)}
            >
              ＋ Search or upload image
            </button>
            <div className="note-visual-editor">
              <span className="tool-label">Note content</span>
              <WidgetVisualEditor ref={widgetEditorRef} value={previewText} onChange={commitWidgetText} />
            </div>
          </>
        )}
        {imagePickerOpen && <ImagePicker onSelect={insertImage} onClose={() => setImagePickerOpen(false)} />}
      </div>
    </div>
  )
}
