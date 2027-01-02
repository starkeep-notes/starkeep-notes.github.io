import { describe, expect, it } from 'vitest'
import { barPages, isPageOpen, morePages, navigation } from './navigation'

const openPages = (pathname: string) =>
  navigation.filter((page) => isPageOpen(page.path, pathname)).map((page) => page.label)

describe('the current page', () => {
  it('is exactly one page, also while a card is open', () => {
    expect(openPages('/')).toEqual(['Board'])
    expect(openPages('/board')).toEqual(['Board'])
    expect(openPages('/board/notes/1')).toEqual(['Board'])
    expect(openPages('/notes/1')).toEqual(['All notes'])
    expect(openPages('/trash/notes/1')).toEqual(['Trash'])
    expect(openPages('/widgets')).toEqual(['Widgets'])
  })

  it('can be reached from the bottom bar or from More', () => {
    expect([...barPages, ...morePages]).toEqual(navigation)
    expect(barPages.map((page) => page.label)).toEqual(['Board', 'All notes', 'Widgets'])
  })
})
