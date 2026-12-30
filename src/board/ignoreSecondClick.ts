/** A dialog that closes at once would let the second half of a double click land on the board behind it. */
export function ignoreSecondClick() {
  const events = ['pointerdown', 'mousedown', 'click'] as const
  const ignore = (event: MouseEvent) => {
    // Pressing a key on a button also makes a click, but one without a count.
    if (event.type === 'click' && event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
  }
  for (const type of events) window.addEventListener(type, ignore, true)
  window.setTimeout(() => {
    for (const type of events) window.removeEventListener(type, ignore, true)
  }, 400)
}
