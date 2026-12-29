import { DocumentPreview } from '../document/DocumentPreview'
import type { Note } from '../data/types'
import { parseWidgetDocument, serializeWidgetDocument } from '../document/widgetDocument'

export function WidgetPreview({
  content,
  notes,
  onChange,
}: {
  content: string
  notes: Note[]
  onChange: (content: string) => void
}) {
  let document: ReturnType<typeof parseWidgetDocument>
  try {
    document = parseWidgetDocument(content)
  } catch {
    return (
      <div className="preview-content">
        <p>{content || 'Start writing your widget'}</p>
      </div>
    )
  }
  return (
    <div className="preview-content">
      <DocumentPreview
        document={document}
        notes={notes}
        onBlockChange={(id, patch) =>
          onChange(
            serializeWidgetDocument({
              ...document,
              blocks: document.blocks.map((block) =>
                block.id === id ? ({ ...block, ...patch } as typeof block) : block,
              ),
            }),
          )
        }
      />
    </div>
  )
}
