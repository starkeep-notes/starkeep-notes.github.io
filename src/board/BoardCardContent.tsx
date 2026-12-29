import type { Note } from '../data/types'
import { DocumentPreview } from '../document/DocumentPreview'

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
  if (note.isWidget)
    return (
      <>
        <span className="widget-card-label">
          {note.widgetPinned ? 'Custom widget' : 'Note widget'}{' '}
          {note.content.blocks.some(
            (block) => 'parts' in block && block.parts.some((part) => part.type === 'token'),
          )
            ? ' · {{ }}'
            : ' · Template'}
        </span>
        <div className="widget-card-content">
          <DocumentPreview
            document={note.content}
            notes={notes}
            maxBlocks={3}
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
        </div>
      </>
    )
  return (
    <>
      <button
        type="button"
        className="board-card-open"
        onClick={(event) => {
          event.stopPropagation()
          onOpen?.()
        }}
      >
        <strong>{note.title}</strong>
        <DocumentPreview document={note.content} notes={notes} maxBlocks={2} className="board-note-preview" />
      </button>
      <div className="board-card-footer">
        <small>{new Date(note.updatedAt).toLocaleDateString()}</small>
      </div>
    </>
  )
}
