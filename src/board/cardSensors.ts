import { MouseSensor, TouchSensor } from '@dnd-kit/core'

/** Parts of a card with their own use. The note's large open button is left out, so it can be dragged. */
const CARD_CONTROLS = [
  'button:not(.board-card-open)',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[contenteditable="true"]',
  '[data-card-control]',
].join(', ')

const startsDrag = (target: EventTarget | null) => target instanceof Element && !target.closest(CARD_CONTROLS)

export class CardMouseSensor extends MouseSensor {
  static activators: typeof MouseSensor.activators = [
    {
      eventName: 'onMouseDown',
      handler: ({ nativeEvent }) => nativeEvent.button === 0 && startsDrag(nativeEvent.target),
    },
  ]
}

export class CardTouchSensor extends TouchSensor {
  static activators: typeof TouchSensor.activators = [
    {
      eventName: 'onTouchStart',
      handler: ({ nativeEvent }) => nativeEvent.touches.length === 1 && startsDrag(nativeEvent.target),
    },
  ]
}
