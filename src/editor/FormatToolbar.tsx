import type { ReactNode } from 'react'
import type { Editor } from '@tiptap/core'
import { canRunBlockAction, type BlockAction } from './blockControls'

type FormatButtonProps = { label: string; active: boolean; onClick: () => void; children: ReactNode }

function FormatButton({ label, active, onClick, children }: FormatButtonProps) {
  return (
    <button
      type="button"
      className={active ? 'active' : ''}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  )
}

type BlockButtonProps = {
  editor: Editor | null
  blockPicked: boolean
  action: BlockAction
  label: string
  children: ReactNode
}

function BlockButton({ editor, blockPicked, action, label, children }: BlockButtonProps) {
  const enabled = Boolean(editor && blockPicked && canRunBlockAction(editor.state, action))
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-disabled={!enabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => enabled && editor?.commands.runBlockAction(action)}
    >
      <svg viewBox="0 0 20 20" focusable="false" aria-hidden="true">
        {children}
      </svg>
    </button>
  )
}

type Props = { editor: Editor | null; blockPicked: boolean; selectionVersion: number }

export function FormatToolbar({ editor, blockPicked, selectionVersion }: Props) {
  const insertLink = () => {
    if (!editor) return
    const current = editor.getAttributes('link').href as string | undefined
    const href = window.prompt('Link URL', current ?? 'https://')
    if (href === null) return
    if (!href.trim()) editor.chain().focus().unsetLink().run()
    else editor.chain().focus().extendMarkRange('link').setLink({ href: href.trim() }).run()
  }
  const block = { editor, blockPicked }
  return (
    <div
      className="rich-format-toolbar"
      role="toolbar"
      aria-label="Text formatting"
      data-selection-version={selectionVersion}
    >
      <div className="rich-format-group" aria-label="Inline formatting">
        <FormatButton
          label="Bold"
          active={editor?.isActive('bold') ?? false}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <strong>B</strong>
        </FormatButton>
        <FormatButton
          label="Italic"
          active={editor?.isActive('italic') ?? false}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <em>I</em>
        </FormatButton>
        <FormatButton
          label="Underline"
          active={editor?.isActive('underline') ?? false}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <u>U</u>
        </FormatButton>
        <FormatButton
          label="Strikethrough"
          active={editor?.isActive('strike') ?? false}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <s>S</s>
        </FormatButton>
      </div>
      <span className="rich-format-separator" aria-hidden="true" />
      <div className="rich-format-group" aria-label="Block formatting">
        <FormatButton
          label="Heading 1"
          active={editor?.isActive('heading', { level: 1 }) ?? false}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <span className="format-heading-icon">H1</span>
        </FormatButton>
        <FormatButton
          label="Heading 2"
          active={editor?.isActive('heading', { level: 2 }) ?? false}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <span className="format-heading-icon">H2</span>
        </FormatButton>
        <FormatButton
          label="Bullet list"
          active={editor?.isActive('bulletList') ?? false}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <svg viewBox="0 0 20 20" focusable="false">
            <circle cx="4" cy="5" r="1.4" />
            <circle cx="4" cy="10" r="1.4" />
            <circle cx="4" cy="15" r="1.4" />
            <path d="M8 5h8M8 10h8M8 15h8" />
          </svg>
        </FormatButton>
        <FormatButton
          label="Numbered list"
          active={editor?.isActive('orderedList') ?? false}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <svg viewBox="0 0 20 20" focusable="false">
            <path d="M3 4h2v4M3 8h3M3 11h3l-3 4h3M9 5h8M9 11h8M9 16h8" />
          </svg>
        </FormatButton>
      </div>
      <span className="rich-format-separator" aria-hidden="true" />
      <div className="rich-format-group" aria-label="Insert formatting">
        <FormatButton label="Link" active={editor?.isActive('link') ?? false} onClick={insertLink}>
          <svg viewBox="0 0 20 20" focusable="false">
            <path d="M8 12 12 8M6.2 13.8l-1 1a3.4 3.4 0 0 1-4.8-4.8l4-4a3.4 3.4 0 0 1 4.8 0M13.8 6.2l1-1a3.4 3.4 0 0 1 4.8 4.8l-4 4a3.4 3.4 0 0 1-4.8 0" />
          </svg>
        </FormatButton>
      </div>
      <span className="rich-format-separator" aria-hidden="true" />
      <div className="rich-format-group" role="group" aria-label="Selected block">
        <BlockButton {...block} action="moveUp" label="Move block up (Alt+↑)">
          <path d="M10 16V4M5 9l5-5 5 5" />
        </BlockButton>
        <BlockButton {...block} action="moveDown" label="Move block down (Alt+↓)">
          <path d="M10 4v12M5 11l5 5 5-5" />
        </BlockButton>
        <BlockButton {...block} action="duplicate" label="Duplicate block">
          <path d="M7 7h9v9H7zM4 13V4h9" />
        </BlockButton>
        <BlockButton {...block} action="delete" label="Delete block">
          <path d="M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10" />
        </BlockButton>
      </div>
    </div>
  )
}
