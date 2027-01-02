import { describe, expect, it, vi } from 'vitest'
import { lazyPart } from './lazyEditors'

describe('a part that is downloaded later', () => {
  it('is downloaded once, and then here at once', async () => {
    const load = vi.fn(async () => ({ name: 'editor' }))
    const part = lazyPart(load)
    expect(part.current()).toBeUndefined()
    await Promise.all([part.load(), part.load()])
    await part.load()
    expect(load).toHaveBeenCalledTimes(1)
    expect(part.current()).toEqual({ name: 'editor' })
  })

  it('can be tried again after it failed', async () => {
    const load = vi.fn(async () => 'editor').mockRejectedValueOnce(new Error('offline'))
    const part = lazyPart(load)
    await expect(part.load()).rejects.toThrow('offline')
    expect(part.current()).toBeUndefined()
    await expect(part.load()).resolves.toBe('editor')
  })
})
