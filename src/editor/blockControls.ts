import { Extension, type Editor } from '@tiptap/core'

export type BlockAction = 'moveUp' | 'moveDown' | 'duplicate' | 'delete'

type EditorState = Editor['state']

/** The top-level blocks touched by the selection. A list counts as one block. */
function selectedBlocks({ doc, selection: { $from, $to } }: EditorState) {
  const first = $from.index(0)
  const end = Math.max(first + 1, $to.indexAfter(0))
  const from = $from.posAtIndex(first, 0)
  let to = from
  for (let index = first; index < end && index < doc.childCount; index++) to += doc.child(index).nodeSize
  return { first, end, from, to }
}

export function canRunBlockAction(state: EditorState, action: BlockAction): boolean {
  const { first, end } = selectedBlocks(state)
  if (action === 'moveUp') return first > 0
  if (action === 'moveDown') {
    const next = state.doc.maybeChild(end)
    // The editor always keeps an empty line at the end; moving past it would only add another.
    return Boolean(next && !(end === state.doc.childCount - 1 && next.isTextblock && !next.childCount))
  }
  return true
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    blockControls: { runBlockAction: (action: BlockAction) => ReturnType }
  }
}

export const BlockControls = Extension.create({
  name: 'blockControls',
  addCommands: () => ({
    runBlockAction:
      (action) =>
      ({ state, tr, dispatch, chain }) => {
        if (!canRunBlockAction(state, action)) return false
        if (!dispatch) return true
        const { doc, selection, schema } = state
        const { first, end, from, to } = selectedBlocks(state)
        // Moving the neighbour instead of the selected blocks keeps the selection where it is.
        if (action === 'moveUp') {
          const previous = doc.child(first - 1)
          tr.insert(to, previous).delete(from - previous.nodeSize, from)
        } else if (action === 'moveDown') {
          const next = doc.child(end)
          tr.delete(to, to + next.nodeSize).insert(from, next)
        } else if (action === 'duplicate') {
          const size = to - from
          tr.insert(to, doc.slice(from, to).content)
          return 'node' in selection
            ? chain()
                .setNodeSelection(from + size)
                .run()
            : chain()
                .setTextSelection({ from: selection.from + size, to: selection.to + size })
                .run()
        } else if (first === 0 && end >= doc.childCount)
          tr.replaceWith(from, to, schema.nodes.paragraph.create())
        else tr.delete(from, to)
        return true
      },
  }),
  addKeyboardShortcuts() {
    return {
      'Alt-ArrowUp': () => this.editor.commands.runBlockAction('moveUp'),
      'Alt-ArrowDown': () => this.editor.commands.runBlockAction('moveDown'),
    }
  },
})
