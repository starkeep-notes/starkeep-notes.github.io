import { useState, type ReactNode } from 'react'
import type { BoardGroup } from '../data/types'
import type { BoardSelection } from './useBoardSelection'
import { EditableName } from './EditableName'
import { CardGrid } from './UngroupedCards'
import { dropAreaProps } from './dropTarget'
import { ResizeCorner } from './ResizeCorner'

const HEIGHTS = ['compact', 'normal', 'tall'] as const

export function BoardGroupSection({
  group,
  cardCount,
  isDropTarget,
  selection,
  onUpdate,
  onDelete,
  onRef,
  children,
}: {
  group: BoardGroup
  cardCount: number
  isDropTarget: boolean
  selection: BoardSelection
  onUpdate: (patch: Partial<BoardGroup>) => void
  onDelete: () => void
  onRef: (element: HTMLElement | null) => void
  /** The group's cards. */
  children: ReactNode
}) {
  const key = `group:${group.id}`
  const [renaming, setRenaming] = useState(false)
  const selected = selection.selectedGroupId === group.id
  const { width, height } = selection.sizeOf(key, {
    width: group.columnSpan,
    height: HEIGHTS.indexOf(group.verticalSize) + 1,
  })
  return (
    <section
      ref={onRef}
      className={`board-widget-group group-span-${width} group-height-${HEIGHTS[height - 1]} ${selected ? 'selected' : ''} ${isDropTarget ? 'is-drop-target' : ''}`}
      {...dropAreaProps(group.id)}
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
        <h3 id={`widget-group-${group.id}`}>
          <EditableName
            name={group.name}
            kind="group"
            editing={renaming}
            onEditingChange={setRenaming}
            onSave={(name) => onUpdate({ name })}
          />
        </h3>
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
            <button type="button" onClick={() => setRenaming(true)}>
              Rename
            </button>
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
                    {span === 1 ? '1 column' : `${span} columns`}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  verticalSize: HEIGHTS[(HEIGHTS.indexOf(group.verticalSize) + 1) % HEIGHTS.length],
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
        <CardGrid id={group.id}>
          {cardCount === 0 ? <p className="board-drop-hint">Drop a card here</p> : children}
        </CardGrid>
      )}
      {selected && (
        <ResizeCorner
          kind="group"
          size={{ width, height }}
          onPreview={(size) => selection.previewResize(key, size)}
          onCommit={(size) =>
            onUpdate({
              columnSpan: size.width as BoardGroup['columnSpan'],
              verticalSize: HEIGHTS[size.height - 1],
            })
          }
        />
      )}
    </section>
  )
}
