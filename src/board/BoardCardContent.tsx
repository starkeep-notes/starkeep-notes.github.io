import { useState, type CSSProperties } from 'react'
import type { Note } from '../data/types'
import { DocumentPreview } from '../document/DocumentPreview'
import { ClippedContent } from './ClippedContent'
import { noteLook } from './noteLook'
import { NotePaper } from './NotePaper'
import { noteStyle } from './noteStyle'
import { notePreview, noteText } from '../notebook/notePreview'

/** Enough to fill the tallest card; the rest would be cut off anyway. */
const MAX_BLOCKS = 12

/** Pictures that did not load. Remembered so that the copy under the pointer does not try them again. */
const brokenPictures = new Set<string>()

/** What a card shows, on the board and in the copy that follows the pointer during a drag. */
export function BoardCardContent({
  note,
  notes,
  onOpen,
  onContentChange,
}: {
  note: Note
  notes: Note[]
  onOpen?: () => void
  onContentChange?: (content: Note['content']) => void
}) {
  const [, setBroken] = useState(0)
  if (note.isWidget)
    return (
      <>
        {/* The themes with cloth and swatches draw them from here, so it stays when there is no text. */}
        <span className="widget-card-header">{note.widgetPinned ? 'Pinned' : ''}</span>
        <ClippedContent className="widget-card-content">
          <DocumentPreview
            document={note.content}
            notes={notes}
            maxBlocks={MAX_BLOCKS}
            excludeImages
            className="widget-card-document"
            onBlockChange={(id, patch) =>
              onContentChange?.({
                ...note.content,
                blocks: note.content.blocks.map((block) =>
                  block.id === id ? ({ ...block, ...patch } as typeof block) : block,
                ),
              })
            }
          />
          {note.content.blocks
            .filter((block) => block.type === 'image')
            .map((image) => (
              <figure className="widget-card-image" key={image.id}>
                <img src={image.src} alt={image.alt} />
                <figcaption>
                  {image.creator}
                  {image.creator && image.license ? ' · ' : ''}
                  {image.license}
                  {image.pageUrl && (
                    <>
                      {' '}
                      ·{' '}
                      <a href={image.pageUrl} target="_blank" rel="noreferrer">
                        Source
                      </a>
                    </>
                  )}
                </figcaption>
              </figure>
            ))}
        </ClippedContent>
      </>
    )
  const blocks = note.content.blocks.filter(
    (block) => block.type !== 'image' || !brokenPictures.has(block.src),
  )
  const content = { ...note.content, blocks }
  const look = noteLook(note.title, content)
  const cover = look?.kind === 'cover' ? look : null
  const hasText = Boolean(noteText(content))
  const { paper, sticker } = noteStyle(note)
  const title = <strong>{note.title}</strong>
  const preview = (
    <ClippedContent className="board-note-preview">
      {hasText ? (
        <DocumentPreview
          document={cover ? { ...content, blocks: blocks.filter((block) => block !== cover.image) } : content}
          notes={notes}
          maxBlocks={MAX_BLOCKS}
        />
      ) : (
        <span>{notePreview({ title: note.title, content })}</span>
      )}
    </ClippedContent>
  )
  const classes = [
    'board-card-open',
    look && `look-${look.kind}`,
    hasText && 'has-text',
    cover?.pictureFirst && 'picture-first',
  ]
  const fit =
    look?.kind === 'short'
      ? ({
          ...Object.fromEntries(look.lines.map((width, index) => [`--line-${index + 1}`, width])),
          '--under': `${look.under}px`,
        } as CSSProperties)
      : undefined
  return (
    <>
      <button
        type="button"
        className={classes.filter(Boolean).join(' ')}
        onClick={(event) => {
          event.stopPropagation()
          onOpen?.()
        }}
      >
        {look?.kind === 'short' ? (
          <div className="note-fit" style={fit}>
            {title}
            {preview}
          </div>
        ) : (
          <>
            {title}
            {/* After the title, so that it is read first; the stylesheet puts the picture on top. */}
            {cover && (
              <div className="note-cover">
                <img
                  src={cover.image.src}
                  alt={cover.image.alt}
                  onError={() => {
                    brokenPictures.add(cover.image.src)
                    setBroken((count) => count + 1)
                  }}
                />
                {(cover.image.creator || cover.image.license) && (
                  <small>{[cover.image.creator, cover.image.license].filter(Boolean).join(' · ')}</small>
                )}
              </div>
            )}
            {preview}
          </>
        )}
      </button>
      <div className="board-card-footer">
        <small>{new Date(note.updatedAt).toLocaleDateString()}</small>
      </div>
      <NotePaper paper={paper} sticker={sticker} title={note.title} />
    </>
  )
}
