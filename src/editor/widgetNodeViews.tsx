import { useEffect, useRef, useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import type { ReactNodeViewProps } from '@tiptap/react'
import { NoveltyWidget } from '../document/NoveltyWidgets'
import { MAX_PICK_LINES, MAX_STOCKS } from '../document/widgetDocument'
import { LinesField } from './LinesField'
import { metricSource, progressSource, tokenSource } from './blockSource'

type BlockViewProps = Pick<ReactNodeViewProps, 'node' | 'updateAttributes'>

export function WidgetMetricView({ node, updateAttributes }: BlockViewProps) {
  const label = String(node.attrs.label ?? '')
  const value = String(node.attrs.value ?? '')
  return (
    <NodeViewWrapper className="widget-block-node" contentEditable={false}>
      <label>
        Metric label
        <input
          aria-label="Metric label"
          value={label}
          onChange={(event) =>
            updateAttributes({
              label: event.target.value,
              source: metricSource(event.target.value, value),
            })
          }
        />
      </label>
      <label>
        Value
        <input
          aria-label="Metric value"
          value={value}
          onChange={(event) =>
            updateAttributes({
              value: event.target.value,
              source: metricSource(label, event.target.value),
            })
          }
        />
      </label>
    </NodeViewWrapper>
  )
}
export function WidgetProgressView({ node, updateAttributes }: BlockViewProps) {
  const label = String(node.attrs.label ?? '')
  const value = String(node.attrs.value ?? '')
  const maximum = String(node.attrs.maximum ?? '100')
  return (
    <NodeViewWrapper className="widget-block-node" contentEditable={false}>
      <label>
        Progress label
        <input
          aria-label="Progress label"
          value={label}
          onChange={(event) =>
            updateAttributes({
              label: event.target.value,
              source: progressSource(event.target.value, value, maximum),
            })
          }
        />
      </label>
      <label>
        Value
        <input
          aria-label="Progress value"
          value={value}
          onChange={(event) =>
            updateAttributes({
              value: event.target.value,
              source: progressSource(label, event.target.value, maximum),
            })
          }
        />
      </label>
      <label>
        Maximum
        <input
          aria-label="Progress maximum"
          value={maximum}
          onChange={(event) =>
            updateAttributes({
              maximum: event.target.value,
              source: progressSource(label, value, event.target.value),
            })
          }
        />
      </label>
    </NodeViewWrapper>
  )
}
export function WidgetImageView({ node }: BlockViewProps) {
  const src = String(node.attrs.src ?? '')
  const alt = String(node.attrs.alt ?? '')
  const creator = String(node.attrs.creator ?? '')
  const license = String(node.attrs.license ?? '')
  const pageUrl = String(node.attrs.pageUrl ?? '')
  return (
    <NodeViewWrapper as="figure" className="widget-image-block" contentEditable={false}>
      <img src={src} alt={alt} />
      <figcaption>
        {creator && <span>{creator}</span>}
        {license && <span>{license}</span>}
        {pageUrl && (
          <a href={pageUrl} target="_blank" rel="noreferrer">
            Source
          </a>
        )}
      </figcaption>
    </NodeViewWrapper>
  )
}
export function WidgetCounterView({ node, updateAttributes }: BlockViewProps) {
  return (
    <NodeViewWrapper className="widget-interactive-node" contentEditable={false}>
      <NoveltyWidget
        block={{
          type: 'counter',
          id: 'editor-counter',
          label: String(node.attrs.label ?? ''),
          count: Number(node.attrs.count ?? 0),
          caption: String(node.attrs.caption ?? ''),
        }}
        onChange={(patch) => updateAttributes(patch)}
      />
    </NodeViewWrapper>
  )
}
export function WidgetCountdownView({ node, updateAttributes }: BlockViewProps) {
  return (
    <NodeViewWrapper className="widget-interactive-node" contentEditable={false}>
      <NoveltyWidget
        block={{
          type: 'countdown',
          id: 'editor-countdown',
          label: String(node.attrs.label ?? ''),
          target: 'friday',
        }}
        onChange={(patch) => updateAttributes(patch)}
      />
    </NodeViewWrapper>
  )
}
export function WidgetLifeAdaptationView({ node, updateAttributes }: BlockViewProps) {
  return (
    <NodeViewWrapper className="widget-interactive-node" contentEditable={false}>
      <NoveltyWidget
        block={{
          type: 'lifeAdaptation',
          id: 'editor-life-adaptation',
          when: String(node.attrs.when ?? ''),
          wisdom: String(node.attrs.wisdom ?? ''),
          response: String(node.attrs.response ?? ''),
          result: String(node.attrs.result ?? ''),
        }}
        onChange={(patch) => updateAttributes(patch)}
      />
    </NodeViewWrapper>
  )
}

const textList = (value: unknown) => (Array.isArray(value) ? value.map(String) : [])

export function WidgetPickView({ node, updateAttributes }: BlockViewProps) {
  const label = String(node.attrs.label ?? '')
  const options = textList(node.attrs.options)
  return (
    <NodeViewWrapper className="widget-interactive-node" contentEditable={false}>
      <NoveltyWidget
        block={{ type: 'pick', id: 'editor-pick', label, result: String(node.attrs.result ?? ''), options }}
        onChange={(patch) => updateAttributes(patch)}
      />
      <div className="widget-block-node">
        <label>
          Name
          <input value={label} onChange={(event) => updateAttributes({ label: event.target.value })} />
        </label>
        <LinesField
          label="Lines to pick from, one per row"
          lines={options}
          maximum={MAX_PICK_LINES}
          onChange={(lines) => updateAttributes({ options: lines })}
        />
      </div>
    </NodeViewWrapper>
  )
}
export function WidgetStocksView({ node, updateAttributes }: BlockViewProps) {
  const label = String(node.attrs.label ?? '')
  const names = textList(node.attrs.names)
  return (
    <NodeViewWrapper className="widget-interactive-node" contentEditable={false}>
      <NoveltyWidget
        block={{ type: 'stocks', id: 'editor-stocks', label, names }}
        onChange={(patch) => updateAttributes(patch)}
      />
      <div className="widget-block-node">
        <label>
          Name
          <input value={label} onChange={(event) => updateAttributes({ label: event.target.value })} />
        </label>
        <LinesField
          label="Stocks, one per row"
          lines={names}
          maximum={MAX_STOCKS}
          onChange={(lines) => updateAttributes({ names: lines })}
        />
      </div>
    </NodeViewWrapper>
  )
}

export function WidgetTokenView({ node, updateAttributes }: BlockViewProps) {
  const key = String(node.attrs.key ?? '')
  const source = String(node.attrs.source ?? '')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(tokenSource(key))
  const popoverRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !popoverRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      requestAnimationFrame(() => triggerRef.current?.focus())
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])
  const save = () => {
    const match = draft.trim().match(/^\{\{\s*([\w.]+)(?:\s*\|[^}]+)?\s*\}\}$/)
    if (match) {
      updateAttributes({ key: match[1], source: draft.trim() })
      setOpen(false)
    }
  }
  return (
    <NodeViewWrapper
      ref={popoverRef}
      as="span"
      className="builder-token-wrap"
      data-widget-token={key}
      contentEditable={false}
    >
      <button
        ref={triggerRef}
        type="button"
        className="builder-token"
        onClick={() => {
          setDraft(source || tokenSource(key))
          setOpen(true)
        }}
        aria-label={`Dynamic value ${key}. Edit token`}
      >
        {key}
      </button>
      {open && (
        <span className="token-popover" role="dialog" aria-label="Edit token syntax">
          <label>
            Token syntax
            <input
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') save()
              }}
            />
          </label>
          <span className="token-popover-actions">
            <button type="button" onClick={save}>
              Save
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setOpen(false)
                requestAnimationFrame(() => triggerRef.current?.focus())
              }}
            >
              Cancel
            </button>
          </span>
        </span>
      )}
    </NodeViewWrapper>
  )
}
