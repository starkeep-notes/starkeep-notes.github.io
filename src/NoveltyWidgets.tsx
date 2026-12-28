import { useEffect, useState, type SyntheticEvent } from 'react'
import type { CounterBlock, CountdownBlock, LifeAdaptationBlock } from './widgetDocument'
import { daysUntilFriday, generateAdaptationResult, incrementCounterCount } from './noveltyWidgetLogic'

type WidgetPatch = { count?: number; when?: string; wisdom?: string; response?: string; result?: string }
type Props = {
  block: CounterBlock | CountdownBlock | LifeAdaptationBlock
  onChange: (patch: WidgetPatch) => void
}

export function NoveltyWidget({ block, onChange }: Props) {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    const nextMidnight = new Date()
    nextMidnight.setHours(24, 0, 0, 50)
    const timer = window.setTimeout(() => setToday(new Date()), nextMidnight.getTime() - Date.now())
    return () => window.clearTimeout(timer)
  }, [today])
  const stopBoardGesture = (event: SyntheticEvent) => event.stopPropagation()
  if (block.type === 'counter')
    return (
      <section
        className="novelty-counter"
        aria-label={block.label}
        onClick={stopBoardGesture}
        onPointerDown={stopBoardGesture}
      >
        <h3>{block.label}</h3>
        <strong className="novelty-count" aria-live="polite">
          {block.count}
        </strong>
        <p>{block.caption}</p>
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
      </section>
    )
  if (block.type === 'countdown')
    return (
      <section
        className="novelty-countdown"
        aria-label={block.label}
        onClick={stopBoardGesture}
        onPointerDown={stopBoardGesture}
      >
        <h3>{block.label}</h3>
        <strong className="novelty-count">{daysUntilFriday(today)}</strong>
        <p>{daysUntilFriday(today) === 1 ? 'day to go' : 'days to go'}</p>
      </section>
    )
  const update = (key: 'when' | 'wisdom' | 'response', value: string) => onChange({ [key]: value })
  return (
    <section
      className="novelty-adaptation"
      aria-label="Life Adaptation Engine"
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
