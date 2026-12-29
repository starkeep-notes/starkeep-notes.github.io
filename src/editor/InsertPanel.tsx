import type { Dispatch, ReactNode, SetStateAction } from 'react'
import type { WidgetTemplate } from '../document/widgetTemplates'

export type InsertCategory = 'templates' | 'elements' | 'pictures'
export type TemplateOption = WidgetTemplate & { source: string }

type CategoryProps = {
  id: InsertCategory
  title: string
  openCategory: InsertCategory | null
  onOpenCategoryChange: Dispatch<SetStateAction<InsertCategory | null>>
  children: ReactNode
}

function Category({ id, title, openCategory, onOpenCategoryChange, children }: CategoryProps) {
  const open = openCategory === id
  return (
    <section className="builder-insert-category">
      <button
        type="button"
        className="builder-insert-category-toggle"
        aria-expanded={open}
        aria-controls={`widget-insert-${id}`}
        onClick={() => onOpenCategoryChange((category) => (category === id ? null : id))}
      >
        <span>{title}</span>
        <span aria-hidden="true">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <div className="builder-insert-category-content" id={`widget-insert-${id}`}>
          {children}
        </div>
      )}
    </section>
  )
}

type Props = {
  openCategory: InsertCategory | null
  onOpenCategoryChange: Dispatch<SetStateAction<InsertCategory | null>>
  templates: TemplateOption[]
  templateChoice: string
  onPickTemplate: (template: TemplateOption) => void
  onInsertBlock: (type: 'heading' | 'metric' | 'progress') => void
  onInsertToken: (key: string) => void
  onPickImage: () => void
}

export function InsertPanel({
  openCategory,
  onOpenCategoryChange,
  templates,
  templateChoice,
  onPickTemplate,
  onInsertBlock,
  onInsertToken,
  onPickImage,
}: Props) {
  const category = { openCategory, onOpenCategoryChange }
  return (
    <aside className="builder-insert-sidebar" aria-label="Insert into widget">
      <h3>Insert</h3>
      <Category {...category} id="templates" title="Templates">
        <div className="preset-list">
          {templates.map((item) => (
            <button
              type="button"
              key={`${item.source}-${item.id}`}
              className={`preset-card ${templateChoice === item.id ? 'selected' : ''}`}
              onClick={() => onPickTemplate(item)}
            >
              <span className={`preset-swatch swatch-${item.accent}`} />
              <span>
                <strong>{item.name}</strong>
                <small>{item.source}</small>
              </span>
            </button>
          ))}
        </div>
      </Category>
      <Category {...category} id="elements" title="Elements">
        <section className="builder-insert-subcategory">
          <h4>Blocks</h4>
          <div className="builder-insert-options" role="group" aria-label="Insert widget block">
            <button
              type="button"
              className="builder-insert-option"
              aria-label="Insert heading block"
              onClick={() => onInsertBlock('heading')}
            >
              <span className="insert-option-preview insert-option-preview-heading" aria-hidden="true">
                <i />
                <i className="insert-preview-medium" />
                <i className="insert-preview-short" />
              </span>
              <span>Heading</span>
            </button>
            <button
              type="button"
              className="builder-insert-option"
              aria-label="Insert metric block"
              onClick={() => onInsertBlock('metric')}
            >
              <span className="insert-option-preview insert-option-preview-metric" aria-hidden="true">
                <i />
                <i />
              </span>
              <span>Metric</span>
            </button>
            <button
              type="button"
              className="builder-insert-option"
              aria-label="Insert progress block"
              onClick={() => onInsertBlock('progress')}
            >
              <span className="insert-option-preview insert-option-preview-progress" aria-hidden="true">
                <i />
                <i />
              </span>
              <span>Progress</span>
            </button>
          </div>
        </section>
        <section className="builder-insert-subcategory">
          <h4>Dynamic values</h4>
          <div className="builder-insert-options">
            {['notes.total', 'notes.latest_title', 'date.today'].map((key) => (
              <button
                type="button"
                className="builder-insert-option"
                key={key}
                aria-label={`Insert ${key} dynamic value`}
                onClick={() => onInsertToken(key)}
              >
                <span
                  className={`insert-option-preview ${key === 'notes.total' ? 'insert-option-preview-token' : key === 'notes.latest_title' ? 'insert-option-preview-title' : 'insert-option-preview-date'}`}
                  aria-hidden="true"
                >
                  {key === 'notes.total' ? (
                    '12'
                  ) : key === 'notes.latest_title' ? (
                    <>
                      <i className="insert-preview-long" />
                      <i className="insert-preview-medium" />
                    </>
                  ) : (
                    <>
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </>
                  )}
                </span>
                <span>{key}</span>
              </button>
            ))}
          </div>
        </section>
      </Category>
      <Category {...category} id="pictures" title="Pictures">
        <button type="button" className="builder-entry" onClick={onPickImage}>
          ＋ Search or upload image
        </button>
        <small className="builder-muted builder-picture-note">
          Images are stored with this widget for offline use.
        </small>
      </Category>
    </aside>
  )
}
