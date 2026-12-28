import { useEffect, useState } from 'react'
import { notesRepository } from '../data/notesRepository'
import type { Note } from '../data/types'
import {
  createTemplateValues,
  loadSavedTemplates,
  renderWidgetTemplate,
  storeTemplates,
  widgetPresets,
  type WidgetStyle,
} from '../document/widgetTemplates'

const widgetVariables = [
  ['notes.total', 'Total notes'],
  ['notes.created_today', 'Notes created today'],
  ['notes.updated_week', 'Notes updated this week'],
  ['notes.words', 'Total words'],
  ['notes.collections', 'Collections'],
  ['notes.widgets', 'Widgets'],
  ['notes.latest_title', 'Latest note'],
  ['notes.latest_date', 'Latest date'],
  ['date.today', 'Today'],
  ['date.greeting', 'Greeting'],
]

function renderPreviewLine(line: string) {
  const cleanLine = line
    .replace(/^\s{0,3}#{1,6}\s*/, '')
    .replace(/^\s*>\s*/, '')
    .replace(/[“”]/g, '')
  const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  )
}

export function WidgetsPage() {
  const [widgetId, setWidgetId] = useState(
    () => localStorage.getItem('starkeep-template-edit') ?? crypto.randomUUID(),
  )
  const [savedTemplates, setSavedTemplates] = useState(() => loadSavedTemplates())
  const [lastEdited] = useState(() => savedTemplates.find((item) => item.id === widgetId))
  const [selectedId, setSelectedId] = useState(() =>
    lastEdited ? (widgetPresets.find((preset) => preset.name === lastEdited.name)?.id ?? 'custom') : 'quote',
  )
  const [template, setTemplate] = useState(lastEdited?.template ?? widgetPresets[0].template)
  const [style, setStyle] = useState<WidgetStyle>(lastEdited?.accent ?? 'cream')
  const [saved, setSaved] = useState(false)
  const [notes, setNotes] = useState<Note[]>([])
  const [showGuide, setShowGuide] = useState(false)
  const [hiddenTemplates, setHiddenTemplates] = useState<string[]>(
    () => JSON.parse(localStorage.getItem('starkeep-hidden-templates') ?? '[]') as string[],
  )
  useEffect(() => {
    const refresh = () => void notesRepository.list().then(setNotes)
    refresh()
    window.addEventListener('starkeep-notes-changed', refresh)
    return () => window.removeEventListener('starkeep-notes-changed', refresh)
  }, [])
  const values = createTemplateValues(notes)
  const choosePreset = (preset: (typeof widgetPresets)[number]) => {
    setWidgetId(crypto.randomUUID())
    setSelectedId(preset.id)
    setTemplate(preset.template)
    setStyle(preset.accent as typeof style)
    setSaved(false)
  }
  const insertVariable = (key: string) => {
    setTemplate((current) => `${current}{{${key}}}`)
    setSaved(false)
  }
  const reusablePresets = widgetPresets.filter((preset) => preset.category !== 'Novelty')
  const customTemplates = savedTemplates.filter(
    (item) => !widgetPresets.some((preset) => preset.id === item.id) && !hiddenTemplates.includes(item.id),
  )
  const visibleTemplates = [...reusablePresets, ...customTemplates]
  const saveTemplate = () => {
    const current = loadSavedTemplates()
    const existing = current.find((item) => item.id === widgetId)
    const widget = {
      id: widgetId,
      name:
        existing?.name ??
        (selectedId === 'custom'
          ? 'Custom widget'
          : (widgetPresets.find((preset) => preset.id === selectedId)?.name ?? 'Widget')),
      template,
      style,
      accent: style,
      category: 'Custom',
      description: existing?.description ?? 'Saved reusable widget template.',
      updatedAt: Date.now(),
    }
    const next = [...current.filter((item) => item.id !== widgetId), widget]
    storeTemplates(next)
    setSavedTemplates(next)
    localStorage.setItem('starkeep-template-edit', widgetId)
    setSaved(true)
  }
  const renameTemplate = () => {
    if (!savedTemplates.some((item) => item.id === widgetId)) return
    const name = window.prompt('Template name', savedTemplates.find((item) => item.id === widgetId)?.name)
    if (!name?.trim()) return
    const next = savedTemplates.map((item) => (item.id === widgetId ? { ...item, name: name.trim() } : item))
    storeTemplates(next)
    setSavedTemplates(next)
  }
  const duplicateTemplate = () => {
    const copy = {
      id: crypto.randomUUID(),
      name: `${savedTemplates.find((item) => item.id === widgetId)?.name ?? 'Widget'} copy`,
      template,
      accent: style,
      style,
      category: 'Custom',
      description: 'Duplicated widget template.',
      updatedAt: Date.now(),
    }
    const next = [...savedTemplates, copy]
    storeTemplates(next)
    setSavedTemplates(next)
    setWidgetId(copy.id)
    setSelectedId('custom')
  }
  const hideTemplate = (id: string) => {
    const next = [...hiddenTemplates, id]
    setHiddenTemplates(next)
    localStorage.setItem('starkeep-hidden-templates', JSON.stringify(next))
  }
  return (
    <section className="widgets-page">
      <header className="widgets-heading">
        <div>
          <p className="eyebrow">Your notebook · Widgets</p>
          <h1>Text widget templates</h1>
          <p className="muted">Design reusable templates for widgets you create from notes.</p>
        </div>
        <button className="primary-button" type="button" onClick={saveTemplate}>
          {saved ? '✓ Template saved' : 'Save template'}
        </button>
      </header>
      <div className="widget-layout">
        <aside className="template-library" aria-label="Widget templates">
          <div className="library-header">
            <div>
              <p className="eyebrow">Level 1</p>
              <h2>Ready-made</h2>
            </div>
            <span className="template-count">
              {reusablePresets.length +
                savedTemplates.filter((item) => !widgetPresets.some((preset) => preset.id === item.id))
                  .length}
            </span>
          </div>
          <p className="library-copy">Choose a design, then make it yours.</p>
          <div className="preset-list">
            {visibleTemplates.map((preset) => (
              <button
                key={preset.id}
                className={`preset-card ${selectedId === preset.id ? 'selected' : ''}`}
                type="button"
                onClick={() => choosePreset(preset)}
              >
                <span className={`preset-swatch swatch-${preset.accent}`} />
                <span>
                  <strong>{preset.name}</strong>
                  <small>{preset.description}</small>
                </span>
                <span className="preset-arrow">→</span>
              </button>
            ))}
          </div>
          <button
            className="template-link"
            type="button"
            onClick={() => {
              setWidgetId(crypto.randomUUID())
              setSelectedId('custom')
              setTemplate('')
              setStyle('ink')
              setSaved(false)
            }}
          >
            ＋ Start from blank
          </button>
          {selectedId === 'custom' && savedTemplates.some((item) => item.id === widgetId) && (
            <div className="template-actions">
              <button type="button" className="text-button" onClick={renameTemplate}>
                Rename
              </button>
              <button type="button" className="text-button" onClick={duplicateTemplate}>
                Duplicate
              </button>
              <button type="button" className="text-button danger" onClick={() => hideTemplate(widgetId)}>
                Hide
              </button>
            </div>
          )}
        </aside>
        <div className="widget-workbench">
          <div
            className={`widget-preview preview-${style}`}
            role="region"
            aria-label="Live widget preview"
            aria-live="polite"
          >
            <div className="preview-topline">
              <span>LIVE PREVIEW</span>
              <span className="preview-status">
                <i /> Updates as you type
              </span>
            </div>
            <div className="preview-content">
              {renderWidgetTemplate(template, values)
                .split('\n')
                .map((line, index) =>
                  line ? (
                    <p key={`${line}-${index}`} className={index === 0 ? 'preview-lead' : ''}>
                      {renderPreviewLine(line)}
                    </p>
                  ) : (
                    <br key={`break-${index}`} />
                  ),
                )}
            </div>
            <div className="preview-footer">
              Generated from a reusable template <span>✦</span>
            </div>
          </div>
          <div className="editor-card" role="region" aria-label="Customize widget">
            <div className="editor-card-heading">
              <div>
                <p className="eyebrow">Level 2 · Customize</p>
                <h2>Compose your widget</h2>
              </div>
              <span className="syntax-badge">Safe template</span>
            </div>
            <textarea
              aria-label="Widget template"
              value={template}
              onChange={(event) => {
                setTemplate(event.target.value)
                setSaved(false)
              }}
              placeholder="Write something with {{dynamic.values}}"
            />
            <div className="editor-tools">
              <div>
                <span className="tool-label">Insert dynamic value</span>
                <div className="variable-picker">
                  {widgetVariables.map(([key, label]) => (
                    <button type="button" key={key} title={label} onClick={() => insertVariable(key)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="style-picker">
                <span className="tool-label">Style</span>
                {(['cream', 'yellow', 'blue', 'green', 'ink'] as const).map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={`style-dot dot-${item} ${style === item ? 'active' : ''}`}
                    aria-label={`${item} style`}
                    onClick={() => setStyle(item)}
                  />
                ))}
              </div>
            </div>
            <div className="language-tip">
              <span>⌘</span>
              <span>
                <strong>Template language</strong> Use <code>{'{{notes.total}}'}</code> for live values. Add{' '}
                <code>{'{{#if condition}}'}</code> after you are ready for more.
              </span>
              <button type="button" className="text-button" onClick={() => setShowGuide(true)}>
                Read guide →
              </button>
            </div>
          </div>
        </div>
      </div>
      {showGuide && (
        <div
          className="template-guide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="template-guide-title"
        >
          <div className="template-guide-card">
            <button type="button" className="text-button" onClick={() => setShowGuide(false)}>
              Close
            </button>
            <h2 id="template-guide-title">Template guide</h2>
            <p>
              Use <code>{'{{notes.total}}'}</code> or any listed variable to insert live notebook values.
            </p>
            <p>
              Markdown headings and <code>{'**bold**'}</code> text are supported in the preview.
            </p>
            <p>Unknown variables remain visible so you can fix them before saving.</p>
          </div>
        </div>
      )}
    </section>
  )
}
