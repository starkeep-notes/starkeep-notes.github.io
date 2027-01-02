import { useEffect, useRef, type ReactNode } from 'react'
import { isPhone } from '../app/usePhone'

/** Content cut off at the card's fixed height. It fades at the bottom while there is more below. */
export function ClippedContent({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // After every render, so that blocks added or removed by an edit are watched too.
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const watched = [box, ...box.children]
    for (const element of watched) watch(element, box)
    const onScroll = () => markClipped([box])
    box.addEventListener('scroll', onScroll)
    return () => {
      for (const element of watched) observer?.unobserve(element)
      box.removeEventListener('scroll', onScroll)
    }
  })
  return (
    <div ref={ref} className={`card-clip ${className}`}>
      {children}
    </div>
  )
}

/** One for all cards, so that they are measured together. Made when first used, as tests have none. */
let observer: ResizeObserver | undefined
const boxes = new WeakMap<Element, HTMLElement>()

function watch(element: Element, box: HTMLElement) {
  observer ??= new ResizeObserver((entries) => {
    const changed = entries.flatMap(({ target }) => boxes.get(target) ?? [])
    markClipped([...new Set(changed)])
  })
  boxes.set(element, box)
  observer.observe(element)
}

/** Measures every box before it changes any, or the browser would lay out the page again for each one. */
function markClipped(changed: HTMLElement[]) {
  const phone = isPhone()
  const measured = changed.map((box) => {
    const clipped = box.scrollTop + box.clientHeight < box.scrollHeight - 1
    return { box, clipped, lastLine: clipped && phone ? lastWholeLine(box) : undefined }
  })
  for (const { box, clipped, lastLine } of measured) {
    box.toggleAttribute('data-clipped', clipped)
    if (lastLine !== undefined) box.style.setProperty('--last-line', `${lastLine}px`)
  }
}

/** Where the last line of text that fits completely ends, from the top of the box. */
function lastWholeLine(box: HTMLElement): number {
  const { top, height } = box.getBoundingClientRect()
  // The Style panel shows cards smaller than they are.
  const scale = height / box.offsetHeight || 1
  const range = document.createRange()
  range.selectNodeContents(box)
  const ends = [...range.getClientRects()].map((line) => (line.bottom - top) / scale)
  return Math.max(0, ...ends.filter((end) => end <= box.clientHeight + 1))
}
