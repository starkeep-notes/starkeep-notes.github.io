import {
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { BoardActions } from './useBoardActions'
import type { BoardCardsView } from './useBoardCards'
import { BOARD_OUTSIDE_DROP_ID, groupIdForDrop } from './boardGroupDisplay'

const boardCollisionDetection: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCenter(args)
  const collisions = pointerWithin(args)
  const cardCollisions = collisions.filter(
    (collision) => !String(collision.id).startsWith('group:') && collision.id !== BOARD_OUTSIDE_DROP_ID,
  )
  if (cardCollisions.length) return cardCollisions
  const groupCollisions = collisions.filter((collision) => String(collision.id).startsWith('group:'))
  if (groupCollisions.length) return groupCollisions
  return collisions.filter((collision) => collision.id === BOARD_OUTSIDE_DROP_ID)
}

/** Props for the board's `DndContext`: dragging a card reorders it or moves it between groups. */
export function useCardDrag(
  { boardCards, noGroupId, groupCards }: BoardCardsView,
  { saveCardOrder }: BoardActions,
) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const dragged = boardCards.find((item) => item.id === active.id)
    if (!dragged || (over && active.id === over.id)) return
    const target = over ? boardCards.find((item) => item.id === over.id) : undefined
    const destinationGroupId = groupIdForDrop(over ? String(over.id) : null, target, noGroupId)
    const sourceGroupId = dragged.groupId
    const destination = groupCards(destinationGroupId).filter((item) => item.id !== dragged.id)
    const targetIndex = target ? destination.findIndex((item) => item.id === target.id) : -1
    destination.splice(targetIndex < 0 ? destination.length : targetIndex, 0, {
      ...dragged,
      groupId: destinationGroupId,
    })
    if (sourceGroupId !== destinationGroupId)
      void saveCardOrder(
        groupCards(sourceGroupId).filter((item) => item.id !== dragged.id),
        sourceGroupId,
      )
    void saveCardOrder(destination, destinationGroupId)
  }
  return { sensors, collisionDetection: boardCollisionDetection, onDragEnd }
}
