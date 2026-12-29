import type { Note } from '../data/types'

/** Where a moved card goes: beside another card, or at the end of the group when there is no target. */
export type CardDrop = {
  /** Undefined for the ungrouped area. */
  groupId: string | undefined
  target?: { cardId: string; side: 'before' | 'after' }
}

/** A card's new group and its position there, counted from 0. */
export type CardPlacement = { id: string; groupId: string | undefined; order: number }

/**
 * The cards to renumber when a card moves, or none when nothing changes. `groupCards` must return every
 * card of a group in order, including those hidden by a search, so that hidden cards keep their places.
 */
export function planCardMove(
  card: Note,
  drop: CardDrop | null,
  groupCards: (groupId: string | undefined) => readonly Note[],
): CardPlacement[] {
  if (!drop || drop.target?.cardId === card.id) return []
  const source = groupCards(card.groupId)
  const destination = groupCards(drop.groupId)
  const sameGroup = destination.some((item) => item.id === card.id)
  const remaining = destination.filter((item) => item.id !== card.id)
  const targetIndex = drop.target ? remaining.findIndex((item) => item.id === drop.target?.cardId) : -1
  const index = targetIndex < 0 ? remaining.length : targetIndex + (drop.target?.side === 'after' ? 1 : 0)
  if (sameGroup && destination[index]?.id === card.id) return []
  return [
    ...(sameGroup
      ? []
      : numberCards(
          source.filter((item) => item.id !== card.id),
          card.groupId,
        )),
    ...numberCards([...remaining.slice(0, index), card, ...remaining.slice(index)], drop.groupId),
  ]
}

function numberCards(cards: readonly Note[], groupId: string | undefined): CardPlacement[] {
  return cards.map((card, order) => ({ id: card.id, groupId, order }))
}
