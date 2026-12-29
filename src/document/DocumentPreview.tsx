import type { ReactNode } from 'react'
import { createTemplateValues, renderWidgetTemplate } from './widgetTemplates'
import type { Note } from '../data/types'
import type { DocumentAst, InlinePart } from './widgetDocument'
import { NoveltyWidget } from './NoveltyWidgets'

function renderInline(parts: InlinePart[], values: Record<string, string>, links = true): ReactNode[] {
  return parts.map((part, index) => {
    const value = renderWidgetTemplate(
      part.type === 'token' ? (part.source ?? `{{${part.key}}}`) : part.text,
      values,
    )
    const content = (part.marks ?? []).reduceRight<ReactNode>((child, mark) => {
      if (mark.type === 'link') {
        if (!links) return child
        try {
          const url = new URL(mark.href ?? '')
          return url.protocol === 'http:' || url.protocol === 'https:' ? (
            <a href={url.toString()} key={`${index}-link`}>
              {child}
            </a>
          ) : (
            child
          )
        } catch {
          return child
        }
      }
      if (mark.type === 'bold') return <strong key={`${index}-bold`}>{child}</strong>
      if (mark.type === 'italic') return <em key={`${index}-italic`}>{child}</em>
      if (mark.type === 'underline') return <u key={`${index}-underline`}>{child}</u>
      if (mark.type === 'strike') return <s key={`${index}-strike`}>{child}</s>
      return <code key={`${index}-code`}>{child}</code>
    }, value)
    return <span key={`${part.type}-${index}`}>{content}</span>
  })
}

function progressPercent(value: string, maximum: string): number {
  const percent = ((Number(value) || 0) / (Number(maximum) || 100)) * 100
  return Math.min(100, Math.max(0, percent))
}

export function DocumentPreview({
  document,
  notes,
  maxBlocks,
  excludeImages = false,
  className = '',
  picture = false,
  onBlockChange,
}: {
  document: DocumentAst
  notes: Note[]
  maxBlocks?: number
  excludeImages?: boolean
  className?: string
  /** Show widgets as they look on the board, but without buttons, fields or links. */
  picture?: boolean
  onBlockChange?: (id: string, patch: Record<string, unknown>) => void
}) {
  const values = createTemplateValues(notes)
  const blocks = document.blocks
    .filter((block) => !excludeImages || block.type !== 'image')
    .slice(0, maxBlocks)
  return (
    <div className={`document-preview ${className}`.trim()}>
      {blocks.map((block) => {
        if (block.type === 'heading') {
          const Heading = `h${block.level}` as 'h1' | 'h2' | 'h3'
          return <Heading key={block.id}>{renderInline(block.parts, values, !picture)}</Heading>
        }
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul'
          return (
            <List key={block.id}>
              {block.items.map((item, index) => (
                <li key={`${block.id}-${index}`}>{renderInline(item, values, !picture)}</li>
              ))}
            </List>
          )
        }
        if (block.type === 'metric')
          return (
            <div className="document-preview-metric" key={block.id}>
              <span>{renderWidgetTemplate(block.label, values)}</span>
              <strong>{renderWidgetTemplate(block.value, values)}</strong>
            </div>
          )
        if (block.type === 'progress') {
          const value = renderWidgetTemplate(block.value, values)
          const maximum = renderWidgetTemplate(block.maximum, values)
          return (
            <div className="document-preview-progress" key={block.id}>
              <span>{renderWidgetTemplate(block.label, values)}</span>
              <strong>
                {value} / {maximum}
              </strong>
              <span className="document-preview-progress-track" aria-hidden="true">
                <i style={{ width: `${progressPercent(value, maximum)}%` }} />
              </span>
            </div>
          )
        }
        if (block.type === 'pick' || block.type === 'stocks')
          return (
            <div key={block.id} className="document-preview-novelty">
              {onBlockChange || picture ? (
                <NoveltyWidget
                  block={block}
                  onChange={onBlockChange && ((patch) => onBlockChange(block.id, patch))}
                />
              ) : (
                <>
                  <strong>{block.label}</strong>
                  <span>
                    {block.type === 'pick' ? block.result || 'Nothing picked yet' : block.names.join(', ')}
                  </span>
                </>
              )}
            </div>
          )
        if (block.type === 'counter' || block.type === 'countdown' || block.type === 'lifeAdaptation')
          return (
            <div key={block.id} className="document-preview-novelty">
              {onBlockChange || picture ? (
                <NoveltyWidget
                  block={block}
                  onChange={onBlockChange && ((patch) => onBlockChange(block.id, patch))}
                />
              ) : (
                <>
                  <strong>
                    {block.type === 'counter'
                      ? block.count
                      : block.type === 'countdown'
                        ? block.label
                        : 'Life Adaptation Engine'}
                  </strong>
                  <span>
                    {block.type === 'lifeAdaptation'
                      ? block.result
                      : block.type === 'counter'
                        ? block.label
                        : 'Friday countdown'}
                  </span>
                </>
              )}
            </div>
          )
        if (block.type === 'image')
          return (
            <figure key={block.id}>
              <img src={block.src} alt={block.alt} />
              <figcaption>
                {block.creator}
                {block.creator && block.license ? ' · ' : ''}
                {block.license}
                {onBlockChange && block.pageUrl && (
                  <>
                    {' · '}
                    <a href={block.pageUrl} target="_blank" rel="noreferrer">
                      Source
                    </a>
                  </>
                )}
              </figcaption>
            </figure>
          )
        return <p key={block.id}>{renderInline(block.parts, values, !picture)}</p>
      })}
    </div>
  )
}
