import { describe, expect, it } from 'vitest'
import css from '../styles/note-paper-themes.css?raw'
import { NOTE_STYLE_CHOICES } from './noteStyle'

type Colour = [number, number, number]

/** The first block of each theme holds its colours. */
function themeColours(theme: string): Map<string, string> {
  const start = css.indexOf(`:root[data-theme='${theme}'] {`)
  const block = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start))
  return new Map([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]))
}

const hex = (value = ''): Colour => {
  expect(value).toMatch(/^#[\da-f]{6}$/)
  return [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16)) as Colour
}
const mix = (top: Colour, share: number, under: Colour) =>
  top.map((value, at) => value * share + under[at] * (1 - share)) as Colour
const luminance = (colour: Colour) => {
  const [red, green, blue] = colour.map((value) =>
    value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}
const contrast = (a: Colour, b: Colour) => {
  const [dark, light] = [luminance(a), luminance(b)].sort((one, two) => one - two)
  return (light + 0.05) / (dark + 0.05)
}

describe.each(['sticker', 'quiet', 'dark', 'sealed-desk', 'tailored'])('note papers in %s', (theme) => {
  const colours = themeColours(theme)
  /** A strength is written as a percentage for `color-mix` and as a number for `opacity`. */
  const strength = (name: string) => {
    const value = colours.get(`${name}-mix`)!
    return value.endsWith('%') ? parseFloat(value) / 100 : Number(value)
  }
  const drawings = (prefix: string) =>
    [...colours.keys()]
      .filter((name) => name.startsWith(prefix) && name.endsWith('-mix'))
      .map((name) => name.slice(0, -4))

  it('has all its colours', () => {
    expect(drawings('art-')).toHaveLength(8)
    expect(drawings('over-')).toHaveLength(2)
  })

  it.each(NOTE_STYLE_CHOICES.colour.map(({ value }) => value))(
    'every ink can be read on %s, also across a drawing with a stain or postmark on it',
    (colour) => {
      const sheet = hex(colours.get(`sheet-${colour}`))
      const calm = Number(colours.get(`calm-${colour}`))
      expect(calm).toBeGreaterThan(0)
      for (const { value: ink } of NOTE_STYLE_CHOICES.ink) {
        const pen = hex(colours.get(`pen-${ink}`))
        const drawn = (name: string, under: Colour) =>
          mix(colours.has(name) ? hex(colours.get(name)) : pen, strength(name) * calm, under)
        const papers = [sheet, ...drawings('art-').map((name) => drawn(name, sheet))]
        const marked = papers.flatMap((paper) => drawings('over-').map((name) => drawn(name, paper)))
        for (const behind of [...papers, ...marked]) expect(contrast(pen, behind)).toBeGreaterThanOrEqual(4.5)
      }
    },
  )
})
