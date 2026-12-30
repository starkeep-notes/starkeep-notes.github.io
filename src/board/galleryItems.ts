import { generateAdaptationResult } from '../document/noveltyWidgetLogic'
import { parseWidgetDocument, type DocumentAst, type DocumentBlock } from '../document/widgetDocument'
import { widgetPresets, type WidgetStyle, type WidgetTemplate } from '../document/widgetTemplates'

export type GalleryItem = Pick<WidgetTemplate, 'name' | 'description' | 'template' | 'accent'> & {
  key: string
}

export type GalleryItems = { fun: GalleryItem[]; everyday: GalleryItem[]; saved: GalleryItem[] }

/** The fun widgets to show first. Others follow in the order they are written in `widgetPresets`. */
const FIRST = [
  'fortune-cookie',
  'decision-maker',
  'mood-market',
  'excuse-generator',
  'life-coach',
  'side-projects',
]
const ACCENTS: readonly unknown[] = ['cream', 'yellow', 'blue', 'green', 'ink'] satisfies WidgetStyle[]

const rank = (id: string) => (FIRST.includes(id) ? FIRST.indexOf(id) : FIRST.length)

const presetItem = ({ id, name, description, template, accent }: WidgetTemplate): GalleryItem => ({
  key: `preset-${id}`,
  name,
  description,
  template,
  accent,
})

const filled = (value: unknown, fallback: string) =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback

/** Newest first. Only entries whose template is not text are dropped; other gaps are filled in. */
function savedItems(saved: unknown, hiddenIds: readonly string[]): GalleryItem[] {
  if (!Array.isArray(saved)) return []
  return (saved as unknown[])
    .flatMap((value, index) => {
      if (typeof value !== 'object' || value === null) return []
      const item = value as Record<string, unknown>
      if (typeof item.template !== 'string' || hiddenIds.includes(String(item.id))) return []
      return {
        // Imported or damaged data can repeat an id.
        key: `saved-${index}`,
        name: filled(item.name, 'Untitled template'),
        description: filled(item.description, 'Saved reusable widget template.'),
        template: item.template,
        accent: (ACCENTS.includes(item.accent) ? item.accent : 'cream') as WidgetStyle,
        updatedAt: Number(item.updatedAt) || 0,
        index,
      }
    })
    .sort((a, b) => b.updatedAt - a.updatedAt || b.index - a.index)
    .map(({ key, name, description, template, accent }) => ({ key, name, description, template, accent }))
}

/**
 * What the widget gallery offers. Saved templates are listed even when they share an id or a name with a
 * built-in one, so nothing the user saved goes missing.
 */
export function galleryItems(saved: unknown, hiddenIds: readonly string[]): GalleryItems {
  // The gallery's own Blank widget does the job of "Custom text".
  const presets = widgetPresets.filter((preset) => preset.id !== 'custom')
  return {
    fun: presets
      .filter((preset) => preset.category === 'Novelty')
      .sort((a, b) => rank(a.id) - rank(b.id))
      .map(presetItem),
    everyday: presets.filter((preset) => preset.category !== 'Novelty').map(presetItem),
    saved: savedItems(saved, hiddenIds),
  }
}

const SAMPLE_LINES = ['The tab you closed was the one you needed.']

function sampleBlock(block: DocumentBlock): DocumentBlock {
  if (block.type === 'pick') {
    const line = block.options.find((option) => SAMPLE_LINES.includes(option)) ?? block.options[0]
    return { ...block, result: block.result || (line ?? '') }
  }
  if (block.type === 'lifeAdaptation')
    return { ...block, result: block.result || generateAdaptationResult(block) }
  return block
}

const isEmptyText = (block: DocumentBlock) =>
  block.type === 'text' && block.parts.every((part) => part.type === 'text' && !part.text.trim())

/** The item as its tile shows it: with a sample result, and without a title that repeats the tile's name. */
export function previewDocument({ name, template }: Pick<GalleryItem, 'name' | 'template'>): DocumentAst {
  const repeatsName = (text: string) => text.trim().toLowerCase() === name.trim().toLowerCase()
  const blocks = parseWidgetDocument(template)
    .blocks.filter(
      (block) =>
        !isEmptyText(block) &&
        !(
          block.type === 'heading' &&
          repeatsName(block.parts.map((part) => (part.type === 'text' ? part.text : '{{}}')).join(''))
        ),
    )
    .map(sampleBlock)
    .map((block) => ('label' in block && repeatsName(block.label) ? { ...block, label: '' } : block))
  return { type: 'document', blocks }
}
