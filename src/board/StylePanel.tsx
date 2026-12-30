import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { shortcutFor } from '../app/shortcuts'
import type { Note, NoteStyle } from '../data/types'
import { BoardCardContent } from './BoardCardContent'
import { boardCardClasses } from './boardLayout'
import { boardCardLayout } from './boardPlacement'
import type { GridSize } from './gridResize'
import { ignoreSecondClick } from './ignoreSecondClick'
import { NotePaper } from './NotePaper'
import { NOTE_STYLE_CHOICES, notePaperProps, noteStyle, PLAIN_STYLE, sameStyle } from './noteStyle'
import { STYLE_SETS, styleName, surpriseStyle } from './noteStyleSets'

/** Wider notes are shown at this width, so that their text stays large enough to read. */
const WIDEST_PREVIEW = 560
const PAPER_SIZE = { width: 250, height: 190 }

/** Something at its real size, made to fit the box around it. */
function Scaled({ size, largest, children }: { size: GridSize; largest: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null)
  const { width, height } = size
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const fit = () => {
      const scale = Math.min(largest, box.clientWidth / width, box.clientHeight / height)
      box.style.setProperty('--scale', String(scale))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    return () => observer.disconnect()
  }, [width, height, largest])
  return (
    <span
      ref={ref}
      className="scaled-box"
      style={{ '--ratio': width / height, '--widest': `${width * largest}px` } as CSSProperties}
      aria-hidden="true"
      inert
    >
      <span className="scaled-card" style={{ width, height }}>
        {children}
      </span>
    </span>
  )
}

/** The note's own card, only to look at. */
function NotePicture({ note, notes }: { note: Note; notes: Note[] }) {
  const { width, height } = boardCardLayout(note)
  return (
    <div
      className={boardCardClasses(note, width, height)}
      data-monogram={[...note.title.trim()][0]?.toUpperCase() ?? ''}
      {...notePaperProps(note)}
    >
      <BoardCardContent note={note} notes={notes} />
    </div>
  )
}

/** One paper without any text on it. */
function PaperPicture({ note }: { note: Note }) {
  return (
    <div className="board-card board-note-card card-height-2 is-blank" {...notePaperProps(note)}>
      <span className="board-card-open" />
      <NotePaper paper={noteStyle(note).paper} sticker="none" title={note.title} />
    </div>
  )
}

function Option({
  group,
  label,
  checked,
  onChoose,
  children,
}: {
  group: string
  label: string
  checked: boolean
  onChoose: () => void
  children: ReactNode
}) {
  return (
    <label className="style-option">
      <input type="radio" name={group} checked={checked} onChange={onChoose} />
      {children}
      <span className="style-option-name">{label}</span>
    </label>
  )
}

/**
 * Dresses one note: a ready-made set, or its paper, colour, ink and sticker one by one. Everything happens
 * to a preview, and `onDone` gets the result.
 */
export function StylePanel({
  note,
  notes,
  size,
  onDone,
  onClose,
}: {
  note: Note
  notes: Note[]
  /** How large the card is on the board, in pixels. */
  size: GridSize
  /** Called with nothing when the note already looks like this. */
  onDone: (style?: NoteStyle) => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const id = useId()
  const [style, setStyle] = useState(() => noteStyle(note))
  // Read once, because the theme cannot change while the panel is open.
  const [sealed] = useState(() => document.documentElement.dataset.theme === 'sealed-desk')
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    const sets = [...(dialog?.querySelectorAll<HTMLInputElement>('fieldset:first-child input') ?? [])]
    ;(sets.find((input) => input.checked) ?? sets[0])?.focus({ preventScroll: true })
    // Closing it while it is still on the page returns focus to where it was.
    return () => dialog?.close()
  }, [])
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      // The board behind has its own Escape.
      event.stopPropagation()
      onClose()
    } else if (shortcutFor(event.nativeEvent, true) === 'menu') onClose()
  }
  const dressed = (change: Partial<NoteStyle>): Note => ({ ...note, noteStyle: { ...style, ...change } })
  const cardSize = { width: Math.min(size.width, WIDEST_PREVIEW), height: size.height }
  const options = <Part extends keyof NoteStyle>(
    part: Part,
    picture: (value: NoteStyle[Part]) => ReactNode,
  ) =>
    NOTE_STYLE_CHOICES[part].map(({ value, label }) => (
      <Option
        key={value}
        group={`${id}-${part}`}
        label={label}
        checked={style[part] === value}
        onChoose={() => setStyle((current) => ({ ...current, [part]: value }))}
      >
        {picture(value)}
      </Option>
    ))
  return (
    <dialog
      ref={dialogRef}
      className="style-panel"
      aria-labelledby={`${id}-title`}
      onKeyDown={onKeyDown}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        // The board would take this for a press beside the selected card.
        event.stopPropagation()
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose()
      }}
    >
      {/* Focusable, so that clicking between the choices keeps the keyboard inside the panel. */}
      <div className="style-body" tabIndex={-1}>
        <header className="style-head">
          <h2 id={`${id}-title`}>Style this note</h2>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
        </header>
        <div className="style-stage">
          <Scaled size={cardSize} largest={1.35}>
            <NotePicture note={dressed({})} notes={notes} />
          </Scaled>
          <p>
            <strong>{note.title}</strong> · <span role="status">{styleName(style)}</span>
          </p>
        </div>
        <div className="style-choices">
          <fieldset>
            <legend>Ready-made sets</legend>
            <div className="style-options is-sets">
              {STYLE_SETS.map((set) => (
                <Option
                  key={set.name}
                  group={`${id}-set`}
                  label={set.name}
                  checked={sameStyle(set.style, style)}
                  onChoose={() => setStyle(set.style)}
                >
                  <span className="style-picture is-card">
                    <Scaled size={cardSize} largest={0.5}>
                      <NotePicture note={dressed(set.style)} notes={notes} />
                    </Scaled>
                  </span>
                </Option>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Paper</legend>
            <div className="style-options">
              {options('paper', (paper) => (
                <span className="style-picture is-paper">
                  <Scaled size={PAPER_SIZE} largest={0.5}>
                    <PaperPicture note={dressed({ paper })} />
                  </Scaled>
                </span>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Paper colour</legend>
            <div className="style-options is-dots">
              {options('colour', (colour) => (
                <span className="style-picture is-dot" data-colour={colour} aria-hidden="true" />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Ink</legend>
            <div className="style-options">
              {options('ink', (ink) => (
                <span
                  className="style-picture is-dot"
                  data-colour={style.colour}
                  data-ink={ink}
                  aria-hidden="true"
                >
                  Aa
                </span>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{sealed ? 'Seal or sticker' : 'Sticker'}</legend>
            <div className="style-options">
              {options('sticker', (sticker) => (
                <span
                  className="style-picture is-sticker"
                  data-colour="white"
                  data-ink="dark"
                  aria-hidden="true"
                >
                  {sticker === 'none' ? '–' : <NotePaper paper="plain" sticker={sticker} title="" />}
                </span>
              ))}
            </div>
          </fieldset>
        </div>
        <footer className="style-foot">
          <button type="button" onClick={() => setStyle((current) => surpriseStyle(current))}>
            Surprise me
          </button>
          <button type="button" onClick={() => setStyle(PLAIN_STYLE)}>
            Back to plain
          </button>
          <button
            type="button"
            className="style-done"
            onClick={() => {
              ignoreSecondClick()
              onDone(sameStyle(style, noteStyle(note)) ? undefined : style)
            }}
          >
            Done
          </button>
        </footer>
      </div>
    </dialog>
  )
}
