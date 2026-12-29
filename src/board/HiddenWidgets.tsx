import type { Note } from '../data/types'

export function HiddenWidgets({ widgets, onShow }: { widgets: Note[]; onShow: (widget: Note) => void }) {
  return (
    <details className="hidden-widgets">
      <summary>
        {widgets.length} hidden {widgets.length === 1 ? 'widget' : 'widgets'}
      </summary>
      <ul>
        {widgets.map((widget) => (
          <li key={widget.id}>
            <span>{widget.title}</span>
            <button
              className="text-button"
              type="button"
              aria-label={`Show ${widget.title}`}
              onClick={() => onShow(widget)}
            >
              Show
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
