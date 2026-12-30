import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { shortcutFor } from '../app/shortcuts'
import type { Note } from '../data/types'
import { DocumentPreview } from '../document/DocumentPreview'
import { loadHiddenTemplateIds, loadSavedTemplates } from '../document/widgetTemplates'
import { ClippedContent } from './ClippedContent'
import { galleryItems, previewDocument, surpriseItem, type GalleryItem } from './galleryItems'

const BLANK_DESCRIPTION = 'Start from nothing in the editor.'

function Tile({
  name,
  description,
  className = '',
  picture,
  onClick,
}: {
  name: string
  description: string
  className?: string
  picture: ReactNode
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        className={`gallery-tile ${className}`.trim()}
        aria-label={`Add ${name}. ${description}`}
        onClick={onClick}
      >
        <span className="gallery-picture" aria-hidden="true" inert>
          {picture}
          <span className="gallery-add">＋ Add</span>
        </span>
        <span className="gallery-text">
          <strong>{name}</strong>
          <small>{description}</small>
        </span>
      </button>
    </li>
  )
}

function WidgetTile({ item, notes, onClick }: { item: GalleryItem; notes: Note[]; onClick: () => void }) {
  return (
    <Tile
      name={item.name}
      description={item.description}
      onClick={onClick}
      picture={
        <div
          className={`board-widget-card preview-${item.accent} gallery-card`}
          data-monogram={[...item.name][0]?.toUpperCase()}
        >
          <ClippedContent className="widget-card-content">
            <DocumentPreview
              document={previewDocument(item)}
              notes={notes}
              className="widget-card-document"
              picture
            />
          </ClippedContent>
        </div>
      }
    />
  )
}

/** Shows what each widget looks like, and adds the one that is clicked. */
export function WidgetGallery({
  notes,
  onAdd,
  onAddBlank,
  onClose,
}: {
  notes: Note[]
  onAdd: (item: GalleryItem) => void
  onAddBlank: () => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const chosen = useRef(false)
  const pressedBackdrop = useRef(false)
  const titleId = useId()
  const [items] = useState(() => galleryItems(loadSavedTemplates(), loadHiddenTemplateIds()))
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    dialog?.querySelector<HTMLElement>('.gallery-tile')?.focus()
    // Closing it while it is still on the page returns focus to where it was.
    return () => dialog?.close()
  }, [])
  const choose = (add: () => void) => {
    if (chosen.current) return
    chosen.current = true
    ignoreSecondClick()
    onClose()
    add()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      // The board behind has its own Escape.
      event.stopPropagation()
      onClose()
    } else if (shortcutFor(event.nativeEvent, true) === 'menu') onClose()
  }
  const section = (title: string, list: GalleryItem[]) => (
    <section aria-label={title}>
      <h3>{title}</h3>
      <ul className="gallery-grid">{list.map(tile)}</ul>
    </section>
  )
  const tile = (item: GalleryItem) => (
    <WidgetTile key={item.key} item={item} notes={notes} onClick={() => choose(() => onAdd(item))} />
  )
  return (
    <dialog
      ref={dialogRef}
      className="widget-gallery"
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
      {/* Focusable, so that clicking between the tiles keeps the keyboard inside the gallery. */}
      <div className="gallery-panel" tabIndex={-1}>
        <header className="gallery-header">
          <h2 id={titleId}>Add a widget</h2>
          <button type="button" className="gallery-close" aria-label="Close" onClick={onClose}>
            × Close
          </button>
        </header>
        <div className="gallery-body">
          <section aria-label="For fun">
            <ul className="gallery-grid">
              <Tile
                name="Blank widget"
                description={BLANK_DESCRIPTION}
                className="gallery-simple"
                picture={<span className="gallery-mark">＋</span>}
                onClick={() => choose(onAddBlank)}
              />
              <Tile
                name="Surprise me"
                description="Adds one of the fun widgets at random."
                className="gallery-simple"
                picture={<span className="gallery-mark">?</span>}
                onClick={() => {
                  const item = surpriseItem(items.fun)
                  if (item) choose(() => onAdd(item))
                }}
              />
              {items.fun.map(tile)}
            </ul>
          </section>
          {section('Everyday', items.everyday)}
          {items.saved.length > 0 && section('Your templates', items.saved)}
        </div>
      </div>
    </dialog>
  )
}

/** The gallery closes at once, so the second half of a double click would land on the board behind it. */
function ignoreSecondClick() {
  const events = ['pointerdown', 'mousedown', 'click'] as const
  const ignore = (event: MouseEvent) => {
    // Pressing a key on a button also makes a click, but one without a count.
    if (event.type === 'click' && event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
  }
  for (const type of events) window.addEventListener(type, ignore, true)
  window.setTimeout(() => {
    for (const type of events) window.removeEventListener(type, ignore, true)
  }, 400)
}
