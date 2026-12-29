import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import {
  WidgetCountdownView,
  WidgetCounterView,
  WidgetImageView,
  WidgetLifeAdaptationView,
  WidgetMetricView,
  WidgetPickView,
  WidgetProgressView,
  WidgetStocksView,
  WidgetTokenView,
} from './widgetNodeViews'

export const WidgetMetric = Node.create({
  name: 'widgetMetric',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({ label: { default: 'Metric' }, value: { default: '0' }, source: { default: '' } }),
  parseHTML: () => [{ tag: 'div[data-widget-metric]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-widget-metric': '' })],
  addNodeView: () => ReactNodeViewRenderer(WidgetMetricView),
})
export const WidgetProgress = Node.create({
  name: 'widgetProgress',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({
    label: { default: 'Progress' },
    value: { default: '0' },
    maximum: { default: '100' },
    source: { default: '' },
  }),
  parseHTML: () => [{ tag: 'div[data-widget-progress]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-widget-progress': '' }),
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetProgressView),
})
export const WidgetImage = Node.create({
  name: 'widgetImage',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({
    src: { default: '' },
    alt: { default: '' },
    title: { default: '' },
    pageUrl: { default: '' },
    creator: { default: '' },
    creatorUrl: { default: '' },
    license: { default: '' },
    licenseUrl: { default: '' },
  }),
  parseHTML: () => [{ tag: 'figure[data-widget-image]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'figure',
    mergeAttributes(
      { 'data-widget-image': '' },
      {
        'data-src': HTMLAttributes.src,
        'data-alt': HTMLAttributes.alt,
        'data-title': HTMLAttributes.title,
        'data-page-url': HTMLAttributes.pageUrl,
        'data-creator': HTMLAttributes.creator,
        'data-creator-url': HTMLAttributes.creatorUrl,
        'data-license': HTMLAttributes.license,
        'data-license-url': HTMLAttributes.licenseUrl,
      },
    ),
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetImageView),
})
export const WidgetCounter = Node.create({
  name: 'widgetCounter',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({
    label: { default: 'Clouds spotted' },
    count: { default: 0 },
    caption: { default: 'Keep looking up' },
  }),
  parseHTML: () => [{ tag: 'div[data-widget-counter]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(
      { 'data-widget-counter': '' },
      {
        'data-label': HTMLAttributes.label,
        'data-count': HTMLAttributes.count,
        'data-caption': HTMLAttributes.caption,
      },
    ),
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetCounterView),
})
export const WidgetCountdown = Node.create({
  name: 'widgetCountdown',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({ label: { default: 'Days until Friday' }, target: { default: 'friday' } }),
  parseHTML: () => [{ tag: 'div[data-widget-countdown]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(
      { 'data-widget-countdown': '' },
      { 'data-label': HTMLAttributes.label, 'data-target': HTMLAttributes.target },
    ),
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetCountdownView),
})
export const WidgetLifeAdaptation = Node.create({
  name: 'widgetLifeAdaptation',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({
    when: { default: 'lemons' },
    wisdom: { default: 'make lemonade' },
    response: { default: 'sell it as a subscription' },
    result: { default: '' },
  }),
  parseHTML: () => [{ tag: 'div[data-widget-life-adaptation]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    mergeAttributes(
      { 'data-widget-life-adaptation': '' },
      {
        'data-when': HTMLAttributes.when,
        'data-wisdom': HTMLAttributes.wisdom,
        'data-response': HTMLAttributes.response,
        'data-result': HTMLAttributes.result,
      },
    ),
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetLifeAdaptationView),
})

/** Keep a value in the copied HTML, so pasting the block keeps its content. */
const jsonAttribute = (name: string, fallback: string | string[]) => ({
  default: fallback,
  parseHTML: (element: HTMLElement): unknown => {
    try {
      return JSON.parse(element.getAttribute(`data-${name}`) ?? '') as unknown
    } catch {
      return fallback
    }
  },
  renderHTML: (attributes: Record<string, unknown>) => ({
    [`data-${name}`]: JSON.stringify(attributes[name]),
  }),
})
export const WidgetPick = Node.create({
  name: 'widgetPick',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({
    label: jsonAttribute('label', ''),
    result: jsonAttribute('result', ''),
    options: jsonAttribute('options', []),
  }),
  parseHTML: () => [{ tag: 'div[data-widget-pick]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-widget-pick': '' })],
  addNodeView: () => ReactNodeViewRenderer(WidgetPickView),
})
export const WidgetStocks = Node.create({
  name: 'widgetStocks',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes: () => ({ label: jsonAttribute('label', ''), names: jsonAttribute('names', []) }),
  parseHTML: () => [{ tag: 'div[data-widget-stocks]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-widget-stocks': '' })],
  addNodeView: () => ReactNodeViewRenderer(WidgetStocksView),
})

export const WidgetToken = Node.create({
  name: 'widgetToken',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  marks: '_',
  addAttributes: () => ({ key: { default: '' }, source: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-widget-token]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    mergeAttributes(HTMLAttributes, { 'data-widget-token': HTMLAttributes.key }),
    0,
  ],
  addNodeView: () => ReactNodeViewRenderer(WidgetTokenView),
})
