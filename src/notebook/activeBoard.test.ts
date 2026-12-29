import { describe, expect, it } from 'vitest'
import { existingBoardId } from './activeBoard'

describe('the remembered board', () => {
  const boards = [{ id: 'home' }, { id: 'work' }]

  it('opens again while it exists', () => {
    expect(existingBoardId('work', boards)).toBe('work')
  })

  it('gives way to the first board when it is missing or was never set', () => {
    expect(existingBoardId('deleted', boards)).toBe('home')
    expect(existingBoardId('', boards)).toBe('home')
    expect(existingBoardId('work', [])).toBe('')
  })
})
