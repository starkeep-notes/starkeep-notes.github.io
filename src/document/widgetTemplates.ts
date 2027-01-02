import type { Note } from '../data/types'
import { parseWidgetDocument, serializeInlineParts, serializeWidgetDocument } from './widgetDocument'

export type WidgetStyle = 'cream' | 'yellow' | 'blue' | 'green' | 'ink'

export type WidgetTemplate = {
  id: string
  name: string
  category: string
  description: string
  template: string
  accent: WidgetStyle
  updatedAt?: number
}

const pickTemplate = (label: string, options: string[]) =>
  serializeWidgetDocument({
    type: 'document',
    blocks: [{ type: 'pick', id: 'pick', label, result: '', options }],
  })

export const widgetPresets: WidgetTemplate[] = [
  {
    id: 'quote',
    name: 'Daily quote',
    category: 'Editorial',
    description: 'A quiet moment of inspiration.',
    template: '“The secret of getting ahead is getting started.”\n\n— Mark Twain\n\nQuote of the day',
    accent: 'cream',
  },
  {
    id: 'counter',
    name: 'Clouds spotted',
    category: 'Novelty',
    description: 'Keep a local tally of sky-gazing.',
    template: '[counter: "Clouds spotted" | 0 | "A little sky-gazing adds up"]',
    accent: 'yellow',
  },
  {
    id: 'friday-countdown',
    name: 'Days until Friday',
    category: 'Novelty',
    description: 'A local-calendar countdown to Friday.',
    template: '[countdown: "Days until Friday" | friday]',
    accent: 'blue',
  },
  {
    id: 'life-adaptation',
    name: 'Life Adaptation Engine',
    category: 'Novelty',
    description: 'Turn your own inputs into a questionable plan.',
    template:
      '[life-adaptation: {"when":"lemons","wisdom":"make lemonade","response":"sell it as a subscription","result":""}]',
    accent: 'green',
  },
  {
    id: 'fortune-cookie',
    name: 'Fortune cookie',
    category: 'Novelty',
    description: 'Suspiciously specific advice, one press at a time.',
    template: pickTemplate('Fortune cookie', [
      'Do not refactor the working code five minutes before dinner.',
      'The tab you closed was the one you needed.',
      'A short walk will solve what three hours of staring did not.',
      'Someone will soon ask if you have a minute. It will not be a minute.',
      'Today is a good day to rename one file and call it progress.',
      'The answer is in the notes you have been avoiding.',
      'Beware of any task described as quick.',
      'You will find the missing sock after buying new socks.',
      'Great things await you after a glass of water.',
      'Your next good idea will arrive in the shower, far from any pen.',
    ]),
    accent: 'yellow',
  },
  {
    id: 'excuse-generator',
    name: 'Excuse generator',
    category: 'Novelty',
    description: 'Plausible reasons why it is not done yet.',
    template: pickTemplate('Excuse generator', [
      'The task is done in spirit. The files are catching up.',
      'I was waiting for the right font.',
      'It worked until somebody looked at it.',
      'I am letting the idea rest, like dough.',
      'My to-do list is doing a silent retreat.',
      'I finished it, but in a dream.',
      'The deadline and I remember things differently.',
      'I made a plan so good that I had to admire it.',
      'Mercury is in a meeting.',
      'I was busy organizing the folder where it will go.',
    ]),
    accent: 'blue',
  },
  {
    id: 'life-coach',
    name: 'AI-free life coach',
    category: 'Novelty',
    description: 'Firm guidance from no intelligence whatsoever.',
    template: pickTemplate('AI-free life coach', [
      'Have you tried turning yourself off and on again?',
      'Drink water. Then blame something else.',
      'You miss every nap you do not take.',
      'Believe in yourself, but save your work first.',
      'Start small. Smaller. That is still too big.',
      'Be the person your to-do list thinks you are.',
      'If at first you do not succeed, have lunch.',
      'Your best is enough. Your average is also quite nice.',
      'Stand up, stretch, and sit down like you mean it.',
      'Let it go. If it was important, it will send an email.',
    ]),
    accent: 'green',
  },
  {
    id: 'side-projects',
    name: 'Side-project incubator',
    category: 'Novelty',
    description: 'Another idea you will not be able to ignore.',
    template: pickTemplate('Side-project incubator', [
      'A weather app, but only for your desk.',
      'A museum of your unfinished drafts.',
      'A map of every bench you have liked.',
      'A tiny radio station for your houseplants.',
      'A dictionary of words your family made up.',
      'A calendar that only knows about snacks.',
      'A field guide to the birds outside one window.',
      'A newsletter with exactly one reader.',
      'A cookbook of meals that need one pan and no patience.',
      'A board game about waiting for the bus.',
    ]),
    accent: 'cream',
  },
  {
    id: 'decision-maker',
    name: 'Decision maker',
    category: 'Novelty',
    description: 'Type your options and let it choose.',
    template: pickTemplate('What’s for dinner?', ['Noodles', 'Rice', 'Leftovers']),
    accent: 'ink',
  },
  {
    id: 'mood-market',
    name: 'Mood market',
    category: 'Novelty',
    description: 'Made-up daily prices for things that matter.',
    template: '[stocks: "Mood market" | "Motivation" | "Curiosity" | "Snack supply"]',
    accent: 'blue',
  },
  {
    id: 'welcome',
    name: 'Welcome message',
    category: 'Personal',
    description: 'A friendly hello for your notebook.',
    template: '# {{date.greeting}}\n\nYou have **{{notes.total}} notes** in your notebook.',
    accent: 'blue',
  },
  {
    id: 'goal',
    name: 'Daily goal',
    category: 'Progress',
    description: 'Make a little progress visible.',
    template: '## Daily goal\n\n{{notes.updated_week}} notes updated\n\n62% of 400 goal',
    accent: 'green',
  },
  {
    id: 'custom',
    name: 'Custom text',
    category: 'Custom',
    description: 'Start with a blank canvas.',
    template: 'Your idea starts here.',
    accent: 'ink',
  },
]

export function createTemplateValues(notes: Note[] = []): Record<string, string> {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
  const activeNotes = notes.filter((note) => !note.deletedAt && !note.isWidget)
  const words = activeNotes.reduce(
    (total, note) =>
      total +
      note.content.blocks.reduce((count, block) => {
        const parts = 'parts' in block ? [block.parts] : block.type === 'list' ? block.items : []
        return (
          count +
          parts.reduce(
            (sum, part) => sum + serializeInlineParts(part).trim().split(/\s+/).filter(Boolean).length,
            0,
          )
        )
      }, 0),
    0,
  )
  const latest = activeNotes.sort((a, b) => b.updatedAt - a.updatedAt)[0]
  const collections = new Set(activeNotes.map((note) => note.collectionId).filter(Boolean))
  const widgets = notes.filter((note) => !note.deletedAt && note.isWidget).length
  return {
    'notes.total': String(activeNotes.length),
    'notes.created_today': String(
      activeNotes.filter((note) => note.createdAt >= startOfToday.getTime()).length,
    ),
    'notes.updated_week': String(activeNotes.filter((note) => note.updatedAt >= weekAgo).length),
    'notes.words': words.toLocaleString(),
    'notes.collections': String(collections.size),
    'notes.widgets': String(widgets),
    'notes.latest_title': latest?.title ?? 'No notes yet',
    'notes.latest_date': latest
      ? new Date(latest.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      : '—',
    'date.today': new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    'date.greeting':
      new Date().getHours() < 12
        ? 'Good morning'
        : new Date().getHours() < 18
          ? 'Good afternoon'
          : 'Good evening',
  }
}

const knownValues = new WeakMap<Note[], { minute: number; values: Record<string, string> }>()

/**
 * The same values, worked out once for all the cards that show the same notes. They hold for the rest of the
 * minute, because some of them depend on the time.
 */
export function sharedTemplateValues(notes: Note[], now = Date.now()): Record<string, string> {
  const minute = Math.floor(now / 60_000)
  const known = knownValues.get(notes)
  if (known?.minute === minute) return known.values
  const values = createTemplateValues(notes)
  knownValues.set(notes, { minute, values })
  return values
}

export const templateValues = createTemplateValues()

export function renderWidgetTemplate(template: string, values = templateValues) {
  return template.replace(
    /{{\s*(?:(note)\(\s*"([^"]+)"\s*\)|([\w.]+))(?:\s*\|[^}]+)?\s*}}/g,
    (
      match: string,
      functionName: string | undefined,
      argument: string | undefined,
      key: string | undefined,
    ) => {
      const resolvedKey = functionName
        ? argument?.toLowerCase() === 'title'
          ? 'notes.latest_title'
          : argument?.toLowerCase() === 'date'
            ? 'notes.latest_date'
            : undefined
        : key
      return resolvedKey && values[resolvedKey] !== undefined ? values[resolvedKey] : match
    },
  )
}

/** The content without what pressing "Pick one" changes, since a pick is easy to repeat. */
function withoutPicks(text: string): string {
  const document = parseWidgetDocument(text)
  const blocks = document.blocks.map((block) => (block.type === 'pick' ? { ...block, result: '' } : block))
  return serializeWidgetDocument({ ...document, blocks }).trim()
}

/** Earlier wordings of built-in templates, which widgets already on a board may still have. */
const EARLIER_TEMPLATES = [
  '# Hello, {{date.greeting}}\n\nYou have **{{notes.total}} notes** in your notebook.',
]

/** Whether replacing this widget's content would lose something the user wrote. */
export function hasOwnContent(text: string, templates: Pick<WidgetTemplate, 'template'>[]): boolean {
  const content = withoutPicks(text)
  const known = [...templates.map((item) => item.template), ...EARLIER_TEMPLATES]
  return content !== '' && !known.some((template) => withoutPicks(template) === content)
}

const TEMPLATES_KEY = 'starkeep-widget-templates'

/** Where a saved value that is not a list is kept aside, so that saving a template does not lose it. */
const DAMAGED_KEY = 'starkeep-widget-templates-damaged'
const ACCENTS: readonly unknown[] = ['cream', 'yellow', 'blue', 'green', 'ink'] satisfies WidgetStyle[]

const filled = (value: unknown, fallback: string) =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback

/** A saved entry with any gaps filled in, or null when it has no template text to offer. */
export function usableTemplate(value: unknown, index: number): WidgetTemplate | null {
  if (typeof value !== 'object' || value === null) return null
  const item = value as Record<string, unknown>
  if (typeof item.template !== 'string') return null
  return {
    ...item,
    // Made from the position, so that it is the same each time the list is read.
    id: filled(typeof item.id === 'number' ? String(item.id) : item.id, `saved-${index}`),
    name: filled(item.name, 'Untitled template'),
    category: filled(item.category, 'Custom'),
    description: filled(item.description, 'Saved reusable widget template.'),
    template: item.template,
    accent: (ACCENTS.includes(item.accent) ? item.accent : 'cream') as WidgetStyle,
    updatedAt: Number(item.updatedAt) || 0,
  }
}

/** The stored value as a list, or undefined when it is something else. */
function storedList(raw: string): unknown[] | undefined {
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? value : undefined
  } catch {
    return undefined
  }
}

/** Entries that cannot be used stay stored after the others, in case they can be repaired by hand. */
export function storeTemplates(templates: WidgetTemplate[]): void {
  const raw = localStorage.getItem(TEMPLATES_KEY)
  const stored = raw === null ? [] : storedList(raw)
  if (!stored) localStorage.setItem(DAMAGED_KEY, raw!)
  const unusable = (stored ?? []).filter((item, index) => item !== null && !usableTemplate(item, index))
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify([...templates, ...unusable]))
}

/** Saved templates the user has hidden on the Widgets page. */
export function loadHiddenTemplateIds(): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem('starkeep-hidden-templates') ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Only entries that can be shown and added. Reading never changes what is stored. */
export function loadSavedTemplates(): WidgetTemplate[] {
  const list = storedList(localStorage.getItem(TEMPLATES_KEY) ?? '[]') ?? []
  return list.flatMap((item, index) => usableTemplate(item, index) ?? [])
}

export const previewContent = (content: string) => content.trim() || 'Start writing your widget'
