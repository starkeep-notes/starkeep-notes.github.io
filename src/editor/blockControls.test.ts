import { Editor, Node } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { describe, expect, it } from 'vitest'
import { BlockControls, canRunBlockAction, type BlockAction } from './blockControls'
import { FlatListItem } from './flatListItem'
import { parseWidgetDocument, serializeWidgetDocument } from '../document/widgetDocument'
import { documentToTiptap, tiptapToDocument } from './widgetDocumentAdapter'

const Metric = Node.create({
  name: 'widgetMetric',
  group: 'block',
  atom: true,
  addAttributes: () => ({ label: {}, value: {}, source: {} }),
})

const open = (text: string, cursor: number) => {
  const editor = new Editor({
    element: null,
    extensions: [
      StarterKit.configure({ listItem: false, trailingNode: false }),
      FlatListItem,
      Metric,
      BlockControls,
    ],
    content: documentToTiptap(parseWidgetDocument(text)),
  })
  editor.commands.setTextSelection(cursor)
  return editor
}
const run = (editor: Editor, ...actions: BlockAction[]) => {
  for (const action of actions) editor.commands.runBlockAction(action)
  return serializeWidgetDocument(tiptapToDocument(editor.getJSON()))
}

describe('block controls', () => {
  it('moves a block and keeps the cursor in it', () => {
    const editor = open('one\ntwo\nthree', 7)
    expect(run(editor, 'moveUp')).toBe('two\none\nthree')
    expect(run(editor, 'moveDown', 'moveDown')).toBe('one\nthree\ntwo')
    expect(run(editor, 'moveDown')).toBe('one\nthree\ntwo')
  })

  it('moves a whole list at once', () => {
    expect(run(open('- a\n- b\nafter', 4), 'moveDown')).toBe('after\n- a\n- b')
  })

  it('moves every selected block together', () => {
    const editor = open('one\ntwo\nthree', 1)
    editor.commands.setTextSelection({ from: 2, to: 7 })
    expect(run(editor, 'moveDown')).toBe('three\none\ntwo')
  })

  it('duplicates a block and continues in the copy', () => {
    const editor = open('one\ntwo', 2)
    expect(run(editor, 'duplicate')).toBe('one\none\ntwo')
    expect(run(editor, 'moveDown')).toBe('one\ntwo\none')
  })

  it('moves, duplicates and deletes a selected widget block', () => {
    const editor = open('one\n[metric: Books | 18]\ntwo', 1)
    editor.commands.setNodeSelection(5)
    expect(run(editor, 'moveUp')).toBe('[metric: Books | 18]\none\ntwo')
    expect(run(editor, 'duplicate', 'moveDown')).toBe('[metric: Books | 18]\none\n[metric: Books | 18]\ntwo')
    expect(run(editor, 'delete')).toBe('[metric: Books | 18]\none\ntwo')
  })

  it('deletes a block, leaving an empty line when it was the only one', () => {
    expect(run(open('one\ntwo', 2), 'delete')).toBe('two')
    expect(run(open('one', 2), 'delete')).toBe('')
  })

  it('does not move a block past the empty last line', () => {
    const editor = open('one\ntwo\n', 7)
    expect(canRunBlockAction(editor.state, 'moveDown')).toBe(false)
    expect(canRunBlockAction(editor.state, 'moveUp')).toBe(true)
  })
})
