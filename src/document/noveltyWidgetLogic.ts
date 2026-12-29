import type { LifeAdaptationBlock } from './widgetDocument'

export function daysUntilFriday(date = new Date()): number {
  return (5 - date.getDay() + 7) % 7
}

export function incrementCounterCount(count: number): number {
  return Number.isSafeInteger(count) && count >= 0 && count < Number.MAX_SAFE_INTEGER ? count + 1 : count
}

/** Every line is equally likely, so the same one can come up twice in a row. */
export function pickLine(options: string[], random = Math.random): string {
  return options[Math.floor(random() * options.length)] ?? ''
}

export type StockQuote = { name: string; change: number }

function hashText(text: string): number {
  let hash = 2166136261
  for (const character of text) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619)
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  return (hash ^ (hash >>> 16)) >>> 0
}

const localDay = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

/** Made-up changes between 0.1% and 15% either way, fixed for each name until local midnight. */
export function stockQuotes(names: string[], date = new Date()): StockQuote[] {
  return names.map((name) => {
    const hash = hashText(`${name.trim().toLowerCase()}|${localDay(date)}`)
    const size = ((hash % 150) + 1) / 10
    return { name, change: (hash >>> 16) & 1 ? size : -size }
  })
}

export const formatChange = (change: number) => `${change < 0 ? '−' : '+'}${Math.abs(change).toFixed(1)}%`

const risingHeadlines = [
  (name: string) => `${name} is at an all-time high.`,
  (name: string) => `${name} is up, and nobody knows why.`,
  (name: string) => `Analysts are cautiously excited about ${name}.`,
]
const fallingHeadlines = [
  (name: string) => `${name} slips while traders take a nap.`,
  (name: string) => `${name} is down. Experts suggest a snack.`,
  (name: string) => `${name} falls, but it has fallen before.`,
]

/** One line about whatever moved the most. */
export function stockHeadline(quotes: StockQuote[], date = new Date()): string {
  if (!quotes.length) return ''
  const biggest = quotes.reduce((top, quote) => (Math.abs(quote.change) > Math.abs(top.change) ? quote : top))
  const headlines = biggest.change > 0 ? risingHeadlines : fallingHeadlines
  return headlines[hashText(localDay(date)) % headlines.length](biggest.name)
}

export function generateAdaptationResult(
  fields: Pick<LifeAdaptationBlock, 'when' | 'wisdom' | 'response'>,
): string {
  return `When life gives you ${fields.when.trim()}, conventional wisdom says to ${fields.wisdom.trim()}. You decide to ${fields.response.trim()}.`
}
