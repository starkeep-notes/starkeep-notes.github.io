/**
 * Where the board can be seen between the top and bottom of the window. On phones its title stays in view
 * above it and the bottom bar below; elsewhere it has the whole height.
 */
export function pageEdges() {
  return {
    top: document.querySelector('.phone-board-header')?.getBoundingClientRect().bottom ?? 0,
    bottom: document.querySelector('.bottom-bar')?.getBoundingClientRect().top ?? window.innerHeight,
  }
}
