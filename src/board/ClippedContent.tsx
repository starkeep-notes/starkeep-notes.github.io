import { useEffect, useRef, type ReactNode } from 'react'

/** Content cut off at the card's fixed height. It fades at the bottom while there is more below. */
export function ClippedContent({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // After every render, so that blocks added or removed by an edit are watched too.
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const update = () =>
      box.toggleAttribute('data-clipped', box.scrollTop + box.clientHeight < box.scrollHeight - 1)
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
