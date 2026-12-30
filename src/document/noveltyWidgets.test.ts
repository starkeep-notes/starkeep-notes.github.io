import { describe, expect, it } from 'vitest'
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

  it('can pick every line, and nothing from an empty list', () => {
    const lines = ['a', 'b', 'c']
    expect([0, 0.34, 0.999].map((value) => pickLine(lines, () => value))).toEqual(lines)
    expect(pickLine([])).toBe('')
  })

  it('flicks through different lines and ends on one that is not the result', () => {
    for (const lines of [
      ['a', 'b'],
      ['a', 'b', 'c'],
    ])
      for (const random of [() => 0, () => 0.5, () => 0.999]) {
        const frames = [...flickerLines(lines, 'a', random), 'a']
        expect(frames).toHaveLength(FLICKER_DELAYS.length + 1)
        frames.slice(1).forEach((line, index) => expect(line).not.toBe(frames[index]))
        for (const line of frames) expect(lines).toContain(line)
      }
    expect(flickerLines(['same', 'same'], 'same')).toEqual([])
  })

  it('slows the flicker down and finishes in about 0.7 seconds', () => {
    FLICKER_DELAYS.slice(1).forEach((delay, index) => expect(delay).toBeGreaterThan(FLICKER_DELAYS[index]))
    expect(FLICKER_DELAYS.reduce((sum, delay) => sum + delay)).toBe(700)
  })

  it('keeps made-up prices the same all day and changes them the next day', () => {
    const names = ['Motivation', 'Curiosity', 'Snack supply']
    const morning = stockQuotes(names, new Date(2026, 11, 29, 0, 1))
    expect(stockQuotes(names, new Date(2026, 11, 29, 23, 59))).toEqual(morning)
    expect(stockQuotes(names, new Date(2026, 11, 30, 0, 1))).not.toEqual(morning)
  })

  it('moves prices both ways, never by zero or more than 15%', () => {
    const changes = Array.from({ length: 365 }, (_, day) =>
      stockQuotes(['Focus'], new Date(2026, 0, 1 + day)),
    )
      .flat()
      .map((quote) => quote.change)
    expect(changes.every((change) => Math.abs(change) >= 0.1 && Math.abs(change) <= 15)).toBe(true)
    const rising = changes.filter((change) => change > 0).length
    expect(rising).toBeGreaterThan(120)
    expect(rising).toBeLessThan(245)
    expect(new Set(changes).size).toBeGreaterThan(100)
  })

  it('writes the headline about the biggest move, in the right direction', () => {
    const date = localDate(2026, 12, 29)
    const calm = { name: 'Calm', change: 0.2 }
    expect(stockHeadline([calm, { name: 'Snacks', change: 9 }], date)).toMatch(
      /Snacks.*(high|why)|excited.*Snacks/,
    )
    expect(stockHeadline([calm, { name: 'Snacks', change: -9 }], date)).toMatch(
      /^Snacks (slips|is down|falls)/,
    )
    expect(stockHeadline([], date)).toBe('')
    expect([4.25, -12].map(formatChange)).toEqual(['+4.3%', '−12.0%'])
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
    expect(
      validateWidgetSyntax(
        `[pick: Fortune | a]\n[pick: "Long" | ""${' | "line"'.repeat(31)}]\n[stocks: Market]\n[stocks: "M"${' | "s"'.repeat(6)}]`,
      ),
    ).toMatchObject([
      { line: 1, message: expect.stringContaining('Pick blocks need') },
      { line: 2, message: expect.stringContaining('up to 30 lines') },
      { line: 3, message: expect.stringContaining('Stocks blocks need') },
      { line: 4, message: expect.stringContaining('up to 5 names') },
    ])
  })
})
