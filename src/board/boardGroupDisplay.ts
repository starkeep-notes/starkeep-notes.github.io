import type { BoardGroup, Note } from '../data/types'

const RESERVED_NO_GROUP_ID = '__no-group__'

export function visibleBoardGroups(activeGroups: readonly BoardGroup[]) {
  return activeGroups.filter((group) => !(group.id === RESERVED_NO_GROUP_ID && group.name === 'No group'))
}

export function createDisplayGroups(activeGroups: readonly BoardGroup[]) {
  const groups = visibleBoardGroups(activeGroups)
  const usedIds = new Set(groups.map((group) => group.id))
  let noGroupId = RESERVED_NO_GROUP_ID
  while (usedIds.has(noGroupId)) noGroupId = `${noGroupId}_`
  return { noGroupId, groups }
}

export function cardsForGroup(cards: readonly Note[], groupId: string, noGroupId: string) {
  return cards.filter((note) =>
    groupId === noGroupId ? !note.groupId || note.groupId === noGroupId : note.groupId === groupId,
  )
}

/** Show cards whose group is missing from this board as ungrouped, so they never disappear. */
export function ungroupStrayCards(cards: readonly Note[], groups: readonly BoardGroup[]): Note[] {
  const groupIds = new Set(groups.map((group) => group.id))
  return cards.map((card) =>
    card.groupId && !groupIds.has(card.groupId) ? { ...card, groupId: undefined } : card,
  )
}
