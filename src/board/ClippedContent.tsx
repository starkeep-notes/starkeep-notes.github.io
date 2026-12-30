import { useEffect, useRef, type ReactNode } from 'react'
import { isPhone } from '../app/usePhone'

/** Content cut off at the card's fixed height. It fades at the bottom while there is more below. */
export function ClippedContent({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // After every render, so that blocks added or removed by an edit are watched too.
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const update = () => {
      const clipped = box.scrollTop + box.clientHeight < box.scrollHeight - 1
      box.toggleAttribute('data-clipped', clipped)
      if (clipped && isPhone()) box.style.setProperty('--last-line', `${lastWholeLine(box)}px`)
    }
    const observer = new ResizeObserver(update)
    for (const element of [box, ...box.children]) observer.observe(element)
    box.addEventListener('scroll', update)
    return () => {
      observer.disconnect()
      box.removeEventListener('scroll', update)
    }
  })
  return (
    <div ref={ref} className={`card-clip ${className}`}>
      {children}
    </div>
  )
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
