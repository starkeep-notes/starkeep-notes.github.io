import { useCallback, useMemo } from 'react'
import type { Note } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import {
  cardsForGroup,
  createDisplayGroups,
  ungroupStrayCards,
  visibleBoardGroups,
} from './boardGroupDisplay'
import { boardCardBoardId, boardCardOrder } from './boardPlacement'
import { notePreview } from '../notebook/notePreview'

export const matchesCardSearch = (note: Pick<Note, 'title' | 'content'>, query: string) =>
  `${note.title} ${notePreview(note.content)}`.toLowerCase().includes(query.toLowerCase())

/** The groups and cards of the active board, with `boardCards` narrowed by the search text. */
export function useBoardCards({ notes, boardGroups, activeBoardId }: NotebookData, query: string) {
  const activeGroups = useMemo(
    () =>
      visibleBoardGroups(boardGroups.filter((group) => group.boardId === activeBoardId)).sort(
        (a, b) => a.order - b.order,
      ),
    [boardGroups, activeBoardId],
  )
  const allBoardCards = useMemo(
    () =>
      ungroupStrayCards(
        notes.filter(
          (note) =>
            !note.deletedAt &&
            (!note.isWidget || !note.widgetHidden) &&
            boardCardBoardId(note) === activeBoardId,
        ),
        activeGroups,
      ),
    [notes, activeBoardId, activeGroups],
  )
  const boardCards = useMemo(
    () =>
      allBoardCards
        .filter((note) => matchesCardSearch(note, query))
        .sort(
          (a, b) =>
            boardCardOrder(a) - boardCardOrder(b) ||
            Number(Boolean(b.widgetPinned)) - Number(Boolean(a.widgetPinned)) ||
            a.createdAt - b.createdAt,
        ),
    [allBoardCards, query],
  )
  const { noGroupId, groups: displayGroups } = useMemo(
    () => createDisplayGroups(activeGroups),
    [activeGroups],
  )
  const groupCards = useCallback(
    (groupId?: string) =>
      cardsForGroup(allBoardCards, groupId ?? noGroupId, noGroupId).sort(
        (a, b) => boardCardOrder(a) - boardCardOrder(b) || a.createdAt - b.createdAt,
      ),
    [allBoardCards, noGroupId],
  )
  /** A group's cards that match the search, in the same order as `groupCards`. */
  const visibleGroupCards = useCallback(
    (groupId?: string) => {
      const visibleIds = new Set(boardCards.map((card) => card.id))
      return groupCards(groupId).filter((card) => visibleIds.has(card.id))
    },
    [boardCards, groupCards],
  )
  return { activeGroups, allBoardCards, boardCards, displayGroups, groupCards, visibleGroupCards }
}

export type BoardCardsView = ReturnType<typeof useBoardCards>
