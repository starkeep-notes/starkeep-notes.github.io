import { generateAdaptationResult } from '../document/noveltyWidgetLogic'
import { parseWidgetDocument, type DocumentAst, type DocumentBlock } from '../document/widgetDocument'
import { usableTemplate, widgetPresets, type WidgetTemplate } from '../document/widgetTemplates'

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

const rank = (id: string) => (FIRST.includes(id) ? FIRST.indexOf(id) : FIRST.length)

const presetItem = ({ id, name, description, template, accent }: WidgetTemplate): GalleryItem => ({
  key: `preset-${id}`,
  name,
  description,
  template,
  accent,
})

/** Newest first. */
function savedItems(saved: unknown, hiddenIds: readonly string[]): GalleryItem[] {
  if (!Array.isArray(saved)) return []
  return (saved as unknown[])
    .flatMap((value, index) => {
      const item = usableTemplate(value, index)
      if (!item || hiddenIds.includes(item.id)) return []
      const { name, description, template, accent, updatedAt = 0 } = item
      // Imported or damaged data can repeat an id.
      return { key: `saved-${index}`, name, description, template, accent, updatedAt, index }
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

/** What Surprise me adds: any of the given widgets, each as likely as the others. */
export function surpriseItem(items: GalleryItem[], random = Math.random): GalleryItem | undefined {
  return items[Math.floor(random() * items.length)]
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
