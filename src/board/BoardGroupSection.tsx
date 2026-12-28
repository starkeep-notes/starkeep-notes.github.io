import type { ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import type { BoardGroup } from '../data/types'
import type { BoardSelection } from './useBoardSelection'
import { ResizeEdgeHandle } from './ResizeEdgeHandle'

function GroupDropTarget({ groupId, name }: { groupId: string; name: string }) {
  const { isOver, setNodeRef } = useDroppable({ id: `group:${groupId}` })
  const setGroupRef = (element: HTMLDivElement | null) =>
    setNodeRef(element?.closest<HTMLElement>('.board-widget-group') ?? element)
  return (
    <div
      ref={setGroupRef}
      className={`group-drop-target ${isOver ? 'is-over' : ''}`}
      aria-label={`Drop card in ${name}`}
    >
      <span>Drop here to move cards into {name}</span>
    </div>
  )
}

export function BoardGroupSection({
  group,
  cardCount,
  selection,
  onUpdate,
  onDelete,
  onRef,
  children,
}: {
  group: BoardGroup
  cardCount: number
  selection: BoardSelection
  onUpdate: (patch: Partial<BoardGroup>) => void
  onDelete: () => void
  onRef: (element: HTMLElement | null) => void
  /** The group's cards. */
  children: ReactNode
}) {
  const key = `group:${group.id}`
  const selected = selection.selectedGroupId === group.id
  const resizing = selection.resizeTarget === key
  const width = selection.resizeValue(`${key}:width`, group.columnSpan)
  const height = selection.resizeValue(
    `${key}:height`,
    group.verticalSize === 'compact' ? 1 : group.verticalSize === 'tall' ? 3 : 2,
  )
  return (
    <section
      ref={onRef}
      className={`board-widget-group group-span-${width} group-height-${height === 1 ? 'compact' : height === 3 ? 'tall' : 'normal'} ${selected ? 'selected' : ''} ${resizing ? 'resize-mode' : ''}`}
      aria-labelledby={`widget-group-${group.id}`}
      tabIndex={0}
      onClick={(event) => {
        if ((event.target as Element).closest('.board-widget-card, .board-note-card')) return
        selection.selectGroup(group.id)
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          selection.selectGroup(group.id)
        }
      }}
    >
      <div className="widget-group-heading">
        <h3 id={`widget-group-${group.id}`}>{group.name}</h3>
        <span>{cardCount}</span>
        {selected && (
          <div className="group-actions">
            <button
              type="button"
              onClick={() => onUpdate({ collapsed: !group.collapsed })}
              aria-expanded={!group.collapsed}
            >
              {group.collapsed ? 'Expand' : 'Collapse'}
            </button>
            <button
              type="button"
              onClick={() => {
                const name = window.prompt('Rename group', group.name)?.trim()
                if (name) onUpdate({ name })
              }}
            >
              Rename
            </button>
            <button type="button" onClick={() => selection.toggleResize(key)}>
              {resizing ? 'Done resize' : 'Resize'}
            </button>
            {resizing && (
              <label className="group-size-picker">
                Width
                <select
                  value={group.columnSpan}
                  onChange={(event) =>
                    onUpdate({ columnSpan: Number(event.target.value) as BoardGroup['columnSpan'] })
                  }
                >
                  {[1, 2, 3, 4].map((span) => (
                    <option key={span} value={span}>
                      {span} columns
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  verticalSize:
                    group.verticalSize === 'compact'
                      ? 'normal'
                      : group.verticalSize === 'normal'
                        ? 'tall'
                        : 'compact',
                })
              }
            >
              Height: {group.verticalSize}
            </button>
            <button type="button" className="danger" onClick={onDelete}>
              Delete
            </button>
          </div>
        )}
      </div>
      {!group.collapsed && (
        <>
          <GroupDropTarget groupId={group.id} name={group.name} />
          <div className="board-widget-grid">{children}</div>
        </>
      )}
      {resizing && (
        <>
          <ResizeEdgeHandle
            container="group"
            axis="horizontal"
            label={group.name}
            value={width}
            maximum={4}
            onPreview={(value) => selection.previewResize(`${key}:width`, value)}
            onCommit={(span) => onUpdate({ columnSpan: span as BoardGroup['columnSpan'] })}
            onEnd={() => selection.clearResizePreview(`${key}:width`)}
          />
          <ResizeEdgeHandle
            container="group"
            axis="vertical"
            label={group.name}
            value={height}
            maximum={3}
            onPreview={(value) => selection.previewResize(`${key}:height`, value)}
            onCommit={(value) =>
              onUpdate({ verticalSize: value === 1 ? 'compact' : value === 2 ? 'normal' : 'tall' })
            }
            onEnd={() => selection.clearResizePreview(`${key}:height`)}
          />
        </>
      )}
    </section>
  )
}
