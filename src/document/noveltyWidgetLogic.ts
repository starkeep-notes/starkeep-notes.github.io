import type { LifeAdaptationBlock } from './widgetDocument'

export function daysUntilFriday(date = new Date()): number {
  return (5 - date.getDay() + 7) % 7
}

export function incrementCounterCount(count: number): number {
  return Number.isSafeInteger(count) && count >= 0 && count < Number.MAX_SAFE_INTEGER ? count + 1 : count
}

export function generateAdaptationResult(
  fields: Pick<LifeAdaptationBlock, 'when' | 'wisdom' | 'response'>,
): string {
  return `When life gives you ${fields.when.trim()}, conventional wisdom says to ${fields.wisdom.trim()}. You decide to ${fields.response.trim()}.`
}
