import { useRef, useState } from 'react'
import { exportBackup, importBackup } from '../data/portability'

export function PortabilityPage() {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const download = async () => {
    const payload = await exportBackup()
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `starkeep-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setStatus('Backup downloaded.')
    setError('')
  }
  const choose = async (mode: 'merge' | 'replace') => {
    const file = fileRef.current?.files?.[0]
    if (!file) {
      setError('Choose a JSON backup first.')
      return
    }
    if (
      mode === 'replace' &&
      !window.confirm('Replace all notes, collections, and references on this device?')
    )
      return
    try {
      const payload = JSON.parse(await file.text()) as unknown
      const result = await importBackup(payload, mode)
      setStatus(
        `Imported ${result.notes} notes, ${result.collections} collections, ${result.webReferences} references, ${result.boards} boards, and ${result.widgetTemplates} widget templates.`,
      )
      setError('')
    } catch (cause) {
      setStatus('')
      setError(cause instanceof Error ? cause.message : 'The backup could not be imported.')
    }
  }
  return (
    <section className="page">
      <p className="eyebrow">Notebook</p>
      <h1>Backup & recovery</h1>
      <p className="muted">Export a versioned JSON backup or restore one from another device.</p>
      <div className="portability-card">
        <button className="primary-button" type="button" onClick={() => void download()}>
          ↓ Export backup
        </button>
        <label className="file-picker">
          Import JSON backup
          <input ref={fileRef} type="file" accept="application/json,.json" />
        </label>
        <div className="portability-actions">
          <button className="text-button" type="button" onClick={() => void choose('merge')}>
            Merge backup
          </button>
          <button className="text-button danger" type="button" onClick={() => void choose('replace')}>
            Replace notebook
          </button>
        </div>
        {status && (
          <p className="success-message" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}
