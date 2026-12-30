import { useEffect, useState, type SyntheticEvent } from 'react'
import type {
  CounterBlock,
  CountdownBlock,
  LifeAdaptationBlock,
  PickBlock,
  StocksBlock,
} from './widgetDocument'
import {
  daysUntilFriday,
  FLICKER_DELAYS,
  flickerLines,
  formatChange,
  generateAdaptationResult,
  incrementCounterCount,
  pickLine,
  stockHeadline,
  stockQuotes,
} from './noveltyWidgetLogic'

type WidgetPatch = { count?: number; when?: string; wisdom?: string; response?: string; result?: string }
type Props = {
  block: CounterBlock | CountdownBlock | LifeAdaptationBlock | PickBlock | StocksBlock
  /** Left out when the widget is only a picture, which then shows no controls or small print. */
  onChange?: (patch: WidgetPatch) => void
}

const stopBoardGesture = (event: SyntheticEvent) => event.stopPropagation()

function PickWidget({ block, onChange }: { block: PickBlock } & Pick<Props, 'onChange'>) {
  const [repeats, setRepeats] = useState(0)
  // Only what is on screen: the result is chosen and saved at the press.
  const [flicker, setFlicker] = useState<{ lines: string[]; step: number } | null>(null)
  useEffect(() => {
    if (!flicker) return
    const step = flicker.step + 1
    const timer = window.setTimeout(
      () => setFlicker(step < flicker.lines.length ? { ...flicker, step } : null),
      FLICKER_DELAYS[flicker.step],
    )
    return () => window.clearTimeout(timer)
  }, [flicker])
  const pick = () => {
    const result = pickLine(block.options)
    setRepeats(result === block.result ? repeats + 1 : 0)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lines = still ? [] : flickerLines(block.options, result)
    setFlicker(lines.length ? { lines, step: 0 } : null)
    onChange?.({ result })
  }
  return (
    <section
      className="novelty-widget novelty-pick"
      aria-label={block.label}
      data-card-control
      onClick={stopBoardGesture}
      onPointerDown={stopBoardGesture}
    >
      {block.label && <h3>{block.label}</h3>}
      {/* Above the answer, so that the button stays put when the answer changes length. */}
      {onChange && (
        <button type="button" disabled={block.options.length < 2} onClick={pick}>
          Pick one
        </button>
      )}
      <div aria-live="polite">
        {flicker ? (
          // Hidden from screen readers, so that they hear the answer once, when it lands.
          <div className="pick-flicker" aria-hidden="true">
            {/* Unseen, it keeps the room the answer will need. */}
            <blockquote>{block.result}</blockquote>
            <blockquote>{flicker.lines[flicker.step]}</blockquote>
          </div>
        ) : (
          <>
            {block.result ? (
              <blockquote>{block.result}</blockquote>
            ) : (
              <p>
                {block.options.length < 2 ? 'Add at least two lines to pick from.' : 'Nothing picked yet.'}
              </p>
            )}
            {repeats > 0 && <p>Same again{'!'.repeat(repeats)}</p>}
          </>
        )}
      </div>
    </section>
  )
}

function StocksWidget({ block, today, picture }: { block: StocksBlock; today: Date; picture: boolean }) {
  const quotes = stockQuotes(block.names, today)
  return (
    <section className="novelty-widget novelty-stocks" aria-label={block.label}>
      {block.label && <h3>{block.label}</h3>}
      {quotes.length ? (
        <>
          <ul>
            {quotes.map((quote, index) => (
              <li key={index}>
                <span>{quote.name}</span>
                <strong>
                  <span aria-hidden="true">{quote.change > 0 ? '▲' : '▼'}</span> {formatChange(quote.change)}
                </strong>
              </li>
            ))}
          </ul>
          {!picture && <p>{stockHeadline(quotes, today)}</p>}
        </>
      ) : (
        <p>Add a name to open the market.</p>
      )}
      {!picture && <small>Made-up numbers, updated daily</small>}
    </section>
  )
}

export function NoveltyWidget({ block, onChange }: Props) {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const nextMidnight = new Date()
    nextMidnight.setHours(24, 0, 0, 50)
    const timer = window.setTimeout(() => setToday(new Date()), nextMidnight.getTime() - Date.now())
    return () => window.clearTimeout(timer)
  }, [today])
  if (block.type === 'pick') return <PickWidget block={block} onChange={onChange} />
  if (block.type === 'stocks') return <StocksWidget block={block} today={today} picture={!onChange} />
  if (block.type === 'counter')
    return (
      <section
        className="novelty-widget novelty-counter"
        aria-label={block.label}
        data-card-control
        onClick={stopBoardGesture}
        onPointerDown={stopBoardGesture}
      >
        {block.label && <h3>{block.label}</h3>}
        <strong className="novelty-count" aria-live="polite">
          {block.count}
        </strong>
        <p>{block.caption}</p>
        {onChange && (
          <button
            type="button"
            aria-label="Add one cloud"
            disabled={block.count >= Number.MAX_SAFE_INTEGER}
            onClick={(event) => {
              event.stopPropagation()
              onChange({ count: incrementCounterCount(block.count) })
            }}
          >
            +1 cloud
          </button>
        )}
      </section>
    )
  if (block.type === 'countdown')
    return (
      <section className="novelty-widget novelty-countdown" aria-label={block.label}>
        {block.label && <h3>{block.label}</h3>}
        <strong className="novelty-count">{daysUntilFriday(today)}</strong>
        <p>{daysUntilFriday(today) === 1 ? 'day to go' : 'days to go'}</p>
      </section>
    )
  if (!onChange)
    return (
      <section className="novelty-widget novelty-adaptation">
        <div className="novelty-result">{block.result}</div>
      </section>
    )
  const update = (key: 'when' | 'wisdom' | 'response', value: string) => onChange({ [key]: value })
  return (
    <section
      className="novelty-widget novelty-adaptation"
      aria-label="Life Adaptation Engine"
      data-card-control
      onClick={stopBoardGesture}
      onPointerDown={stopBoardGesture}
    >
      <h3>Life Adaptation Engine</h3>
      <label>
        When life gives you…
        <input value={block.when} onChange={(event) => update('when', event.target.value)} />
      </label>
      <label>
        Conventional wisdom says…
        <input value={block.wisdom} onChange={(event) => update('wisdom', event.target.value)} />
      </label>
      <label>
        Your actual response…
        <input value={block.response} onChange={(event) => update('response', event.target.value)} />
      </label>
      <div className="novelty-result" aria-live="polite">
        {block.result || 'Your wildly practical plan will appear here.'}
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onChange({ result: generateAdaptationResult(block) })
        }}
      >
        Generate nonsense
      </button>
    </section>
  )
}
