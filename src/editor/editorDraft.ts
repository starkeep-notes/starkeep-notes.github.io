import { boardCardBoardId } from '../board/boardPlacement'
import type { Note, NoteContent } from '../data/types'
import { parseWidgetDocument, serializeWidgetDocument } from '../document/widgetDocument'

/** Text rendering is intentionally a view choice; tokens remain structured in storage. */
export function plainText(content: NoteContent): string {
  return serializeWidgetDocument(content)
}

export function plainContent(text: string): NoteContent {
  return parseWidgetDocument(text)
}

export type NoteDraft = Pick<Note, 'title' | 'collectionId' | 'boardId' | 'content' | 'widgetStyle'> & {
  isWidget: boolean
}

/** The fields an editor save changes. Moving to another board leaves the old board's group behind. */
export function draftPatch(note: Note, draft: NoteDraft, updatedAt: number): Partial<Note> {
  const patch: Partial<Note> = {
    title: draft.title.trim() || 'Untitled note',
    collectionId: draft.collectionId || undefined,
    boardId: draft.isWidget ? note.boardId : draft.boardId || undefined,
    isWidget: draft.isWidget,
    widgetStyle: draft.isWidget ? draft.widgetStyle : undefined,
    widgetBoardId: draft.isWidget ? draft.boardId || undefined : note.widgetBoardId,
    content: draft.content,
    updatedAt,
  }
  const moved = boardCardBoardId({ ...note, ...patch }) !== boardCardBoardId(note)
  return moved ? { ...patch, groupId: undefined } : patch
}
