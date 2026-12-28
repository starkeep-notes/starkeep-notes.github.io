import { useEffect, useState, type RefObject } from 'react'
import type { Board } from '../data/types'
import type { NotebookData } from '../notebook/useNotebookData'
import type { BoardActions } from './useBoardActions'

/** The board picker and settings panel: what is open, what is typed, and what their buttons do. */
export function useBoardSettings({
  data: { boards, activeBoardId, setActiveBoardId },
  actions,
  triggerRef,
  onDeselectCard,
}: {
  data: NotebookData
  actions: BoardActions
  triggerRef: RefObject<HTMLButtonElement | null>
  onDeselectCard: () => void
}) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'create' | 'manage'>('manage')
  const [name, setName] = useState('')
  const [status, setStatus] = useState('')
  const activeBoard = boards.find((item) => item.id === activeBoardId)
  useEffect(() => {
    if (!open) return
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      requestAnimationFrame(() => triggerRef.current?.focus())
    }
    document.addEventListener('keydown', dismissOnEscape)
    return () => document.removeEventListener('keydown', dismissOnEscape)
  }, [open, triggerRef])
  const createBoard = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setStatus('Enter a board name.')
      return
    }
    const newBoard = await actions.createBoard(trimmed)
    onDeselectCard()
    setMode('manage')
    setName(newBoard.name)
    setStatus('Board created locally.')
  }
  const startCreatingBoard = () => {
    onDeselectCard()
    setMode('create')
    setName('')
    setStatus('')
    setOpen(true)
  }
  const switchBoard = (item: Board) => {
    setActiveBoardId(item.id)
    onDeselectCard()
    setOpen(false)
    setStatus('')
  }
  const openSettings = (item = activeBoard) => {
    if (!item) return
    setActiveBoardId(item.id)
    onDeselectCard()
    setMode('manage')
    setName(item.name)
    setStatus('')
    setOpen(true)
  }
  const renameBoard = async () => {
    if (!activeBoard || !name.trim()) {
      setStatus('Enter a board name.')
      return
    }
    const updated = await actions.renameBoard(activeBoard, name.trim())
    setName(updated.name)
    setStatus('Board renamed locally.')
  }
  const close = () => {
    setOpen(false)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const deleteBoard = async () => {
    if (!activeBoard) return
    if (boards.length <= 1) {
      setStatus('Keep at least one board. Create another board before deleting this one.')
      return
    }
    const replacement = boards.find((item) => item.id !== activeBoard.id)
    if (
      !replacement ||
      !window.confirm(`Delete “${activeBoard.name}”? Its cards will move to “${replacement.name}”.`)
    )
      return
    await actions.deleteBoard(activeBoard, replacement)
    onDeselectCard()
    setOpen(false)
  }
  return {
    open,
    mode,
    name,
    setName,
    status,
    activeBoard,
    createBoard,
    startCreatingBoard,
    switchBoard,
    openSettings,
    renameBoard,
    close,
    deleteBoard,
  }
}

export type BoardSettingsState = ReturnType<typeof useBoardSettings>
