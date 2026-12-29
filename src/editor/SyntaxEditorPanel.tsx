import { SyntaxCodeEditor } from './SyntaxCodeEditor'
import type { Note } from '../data/types'
import { WidgetPreview } from './WidgetPreview'
import { validateWidgetSyntax, type SyntaxIssue } from './widgetSyntax'
import { previewContent, type WidgetStyle } from '../document/widgetTemplates'

export function SyntaxEditorPanel({
  content,
  notes,
  onChange,
  widgetStyle,
}: {
  content: string
  notes: Note[]
  onChange: (content: string) => void
  widgetStyle: WidgetStyle
}) {
  const issues: SyntaxIssue[] = validateWidgetSyntax(content)
  return (
    <div className="syntax-workbench">
      <div className="syntax-editor-panel">
        <div className="syntax-editor-heading">
          <span className="syntax-badge">syntax</span>
          <span className={`syntax-status ${issues.length ? 'has-errors' : ''}`}>
            {issues.length ? `⚠ ${issues.length} ${issues.length === 1 ? 'issue' : 'issues'}` : '✓ No errors'}
          </span>
        </div>
        <SyntaxCodeEditor value={content} issues={issues} onChange={onChange} />
        {issues.length > 0 ? (
          <div className="syntax-issues" role="alert">
            {issues.map((issue) => (
              <div key={`${issue.line}-${issue.message}`}>
                <strong>Line {issue.line}</strong>
                {issue.message}
              </div>
            ))}
          </div>
        ) : (
          <div className="syntax-hint">
            <strong>Hint</strong> Use <code>{'{{ notes.total }}'}</code> for a live value, or{' '}
            <code>{'{{ note("title") }}'}</code> to read a note.
          </div>
        )}
      </div>
      <aside className="syntax-reference">
        <div className="syntax-preview-heading">Live preview</div>
        <div className={`syntax-preview-card preview-${widgetStyle}`}>
          <WidgetPreview content={previewContent(content)} notes={notes} onChange={onChange} />
        </div>
        <div className="syntax-preview-heading">Cheat sheet</div>
        <div className="syntax-cheat-sheet">
          <p>
            <code>{'{{ note("title") }}'}</code>
            <span>Read one note</span>
          </p>
          <p>
            <code>{'{{ notes where tag = "x" }}'}</code>
            <span>Filter notes</span>
          </p>
          <p>
            <code>{'{{ value | ago }}'}</code>
            <span>Format a value</span>
          </p>
          <p>
            <code>{'[metric: Label | value]'}</code>
            <span>Show a metric</span>
          </p>
          <p>
            <code>{'[progress: Label | value | max]'}</code>
            <span>Show progress</span>
          </p>
          <p>
            <code>{'[counter: "Label" | 0 | "Caption"]'}</code>
            <span>Local persistent counter; quote strings containing |</span>
          </p>
          <p>
            <code>{'[countdown: "Label" | friday]'}</code>
            <span>Local days to the upcoming Friday; today is 0</span>
          </p>
          <p>
            <code>{'[life-adaptation: {"when":"…","wisdom":"…","response":"…","result":"…"}]'}</code>
            <span>JSON strings; keys are required</span>
          </p>
          <p>
            <code>{'[pick: "Name" | "" | "Line" | "Line"]'}</code>
            <span>A button that picks one of up to 30 lines; the second part is the last result</span>
          </p>
          <p>
            <code>{'[stocks: "Name" | "Coffee" | "Focus"]'}</code>
            <span>Made-up daily prices for up to 5 names</span>
          </p>
        </div>
      </aside>
    </div>
  )
}
