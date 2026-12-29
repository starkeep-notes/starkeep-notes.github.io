import { useState } from 'react'

const toLines = (text: string) => text.split('\n').filter((line) => line.trim() !== '')

type Props = { label: string; lines: string[]; maximum: number; onChange: (lines: string[]) => void }

/** Edit a list as plain text. Blank rows stay visible while typing but are never saved. */
export function LinesField({ label, lines, maximum, onChange }: Props) {
  const [draft, setDraft] = useState(lines.join('\n'))
  const typed = toLines(draft)
  const saved = lines.join('\n')
  // Undo and syntax edits change the lines from outside, so the draft gives way to them.
  const text = typed.slice(0, maximum).join('\n') === saved ? draft : saved
  return (
    <label className="lines-field">
      {label}
      <textarea
        rows={Math.min(12, text.split('\n').length + 3)}
        value={text}
        onChange={(event) => {
          setDraft(event.target.value)
          onChange(toLines(event.target.value).slice(0, maximum))
        }}
      />
      {text === draft && typed.length > maximum && (
        <span role="status">Only the first {maximum} rows are saved.</span>
      )}
    </label>
  )
}
