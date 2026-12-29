import type { WidgetBlockSelection } from './WidgetVisualEditor'
import { metricSource, progressSource } from './blockSource'

type FieldProps = { label: string; value: string; onChange: (value: string) => void }

function Field({ label, value, onChange }: FieldProps) {
  return (
    <label>
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

type Props = {
  selectedBlock: WidgetBlockSelection | null
  onUpdate: (attrs: Record<string, unknown>) => void
}

function BlockFields({ selectedBlock, onUpdate }: Props) {
  if (!selectedBlock)
    return <p className="builder-muted">Select a block in the canvas to edit its properties.</p>
  const attr = (name: string) => String(selectedBlock.attrs[name] ?? '')
  if (selectedBlock.type === 'heading')
    return (
      <label>
        Level
        <select
          value={String(selectedBlock.attrs.level ?? 2)}
          onChange={(event) => onUpdate({ level: Number(event.target.value) })}
        >
          <option value="1">Heading 1</option>
          <option value="2">Heading 2</option>
          <option value="3">Heading 3</option>
        </select>
      </label>
    )
  if (selectedBlock.type === 'widgetMetric')
    return (
      <>
        <Field
          label="Label"
          value={attr('label')}
          onChange={(label) => onUpdate({ label, source: metricSource(label, attr('value')) })}
        />
        <Field
          label="Value"
          value={attr('value')}
          onChange={(value) => onUpdate({ value, source: metricSource(attr('label'), value) })}
        />
      </>
    )
  if (selectedBlock.type === 'widgetProgress')
    return (
      <>
        <Field
          label="Label"
          value={attr('label')}
          onChange={(label) =>
            onUpdate({ label, source: progressSource(label, attr('value'), attr('maximum')) })
          }
        />
        <Field
          label="Value"
          value={attr('value')}
          onChange={(value) =>
            onUpdate({ value, source: progressSource(attr('label'), value, attr('maximum')) })
          }
        />
        <Field
          label="Maximum"
          value={attr('maximum')}
          onChange={(maximum) =>
            onUpdate({ maximum, source: progressSource(attr('label'), attr('value'), maximum) })
          }
        />
      </>
    )
  if (selectedBlock.type === 'widgetImage')
    return <Field label="Alt text" value={attr('alt')} onChange={(alt) => onUpdate({ alt })} />
  if (selectedBlock.type === 'widgetPick' || selectedBlock.type === 'widgetStocks')
    return <p className="builder-muted">Edit the name and rows below the widget in the canvas.</p>
  return <p className="builder-muted">Text block selected. Type in the canvas to edit it.</p>
}

export function BlockProperties(props: Props) {
  return (
    <aside className="builder-properties" aria-label="Selected block properties">
      <h3>Properties</h3>
      <BlockFields {...props} />
    </aside>
  )
}
