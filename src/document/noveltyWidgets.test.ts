import { describe, expect, it } from 'vitest'
import { daysUntilFriday, generateAdaptationResult, incrementCounterCount } from './noveltyWidgetLogic'
import { parseWidgetDocument, serializeWidgetDocument } from './widgetDocument'
import { validateWidgetSyntax } from '../editor/widgetSyntax'

const localDate = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12)

describe('novelty widgets', () => {
  it('counts local calendar days to Friday, including Friday as zero', () => {
    expect(daysUntilFriday(localDate(2026, 10, 26))).toBe(4) // Monday
    expect(daysUntilFriday(localDate(2026, 10, 30))).toBe(0) // Friday
    expect(daysUntilFriday(localDate(2026, 10, 31))).toBe(6) // Saturday
  })

  it('increments the counter action without exceeding a safe integer', () => {
    expect(incrementCounterCount(0)).toBe(1)
    expect(incrementCounterCount(Number.MAX_SAFE_INTEGER)).toBe(Number.MAX_SAFE_INTEGER)
  })

  it('generates a local adaptation response from current inputs', () => {
    expect(
      generateAdaptationResult({
        when: 'lemons',
        wisdom: 'make lemonade',
        response: 'sell it as a subscription',
      }),
    ).toBe(
      'When life gives you lemons, conventional wisdom says to make lemonade. You decide to sell it as a subscription.',
    )
  })

  it('keeps counter and form interaction state in serializable canonical content', () => {
    const source =
      '[counter: "Clouds spotted" | 0 | "Look up"]\n[life-adaptation: {"when":"lemons","wisdom":"make lemonade","response":"sell it","result":""}]'
    const document = parseWidgetDocument(source)
    const changed = {
      ...document,
      blocks: document.blocks.map((block) =>
        block.type === 'counter'
          ? { ...block, count: block.count + 1 }
          : block.type === 'lifeAdaptation'
            ? { ...block, response: 'sell it as a subscription', result: 'Generated locally' }
            : block,
      ),
    }
    expect(parseWidgetDocument(serializeWidgetDocument(changed)).blocks).toMatchObject([
      { type: 'counter', count: 1 },
      { type: 'lifeAdaptation', response: 'sell it as a subscription', result: 'Generated locally' },
    ])
  })

  it('reports malformed widget syntax with its line number', () => {
    expect(validateWidgetSyntax('[counter: nope]\n[life-adaptation: {broken}]')).toMatchObject([
      { line: 1, message: expect.stringContaining('Counter blocks need') },
      { line: 2, message: expect.stringContaining('invalid JSON') },
    ])
  })
})
