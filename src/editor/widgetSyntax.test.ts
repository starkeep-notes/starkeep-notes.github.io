import { describe, expect, it } from 'vitest'
import { parseWidgetDocument } from '../document/widgetDocument'
import { validateWidgetSyntax } from './widgetSyntax'

describe('widget syntax validation', () => {
  it.each([
    ['[metric: Notes | 12]', 'metric'],
    ['[metric: Notes | {{notes.total}}]', 'metric'],
    ['[metric:  | ]', 'metric'],
    ['[progress: Goal | 3 | 10]', 'progress'],
    ['[pick: "Dinner" | "" | "Rice" | "Soup"]', 'pick'],
    ['[pick: "Emptied" | ""]', 'pick'],
    ['[stocks: "Market" | "Focus"]', 'stocks'],
    ['  [counter: "Clouds" | 1 | "Look up"]  ', 'counter'],
  ])('accepts %s and parses it as a block', (line, type) => {
    expect(validateWidgetSyntax(line)).toEqual([])
    expect(parseWidgetDocument(line).blocks[0].type).toBe(type)
  })

  it.each(['[metric: Notes]', '[metric: Notes | 12', '[progress: Goal | 3]'])('reports %s', (line) => {
    expect(validateWidgetSyntax(line)).toHaveLength(1)
    expect(parseWidgetDocument(line).blocks[0].type).toBe('text')
  })
})
