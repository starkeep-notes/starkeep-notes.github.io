import { memo, type ReactNode } from 'react'
import type { NoteStyle } from '../data/types'
import { paperInitial } from './noteStyle'

const LEAVES = (
  <>
    <ellipse cx="30" cy="26" rx="21" ry="9" transform="rotate(32 30 26)" />
    <ellipse cx="66" cy="38" rx="21" ry="9" transform="rotate(-32 66 38)" />
    <ellipse cx="28" cy="56" rx="21" ry="9" transform="rotate(32 28 56)" />
    <ellipse cx="72" cy="68" rx="21" ry="9" transform="rotate(-32 72 68)" />
    <ellipse cx="32" cy="86" rx="20" ry="9" transform="rotate(32 32 86)" />
  </>
)

/** The papers that need more than the stylesheet can draw by itself. */
const PAPER_ART: Partial<Record<NoteStyle['paper'], ReactNode>> = {
  leaf: (
    <svg className="paper-leaf" viewBox="0 0 100 120">
      <path d="M50 118Q54 66 44 6" />
      {LEAVES}
    </svg>
  ),
  hills: (
    <>
      <svg className="paper-hills" viewBox="0 0 300 74" preserveAspectRatio="none">
        <path className="far" d="M0 40Q50 6 110 30T220 22 300 28V74H0z" />
        <path className="near" d="M0 58Q70 32 150 50T300 44V74H0z" />
      </svg>
      <svg className="paper-trees" viewBox="0 0 62 44">
        <path d="M14 2l9 16h-5l8 14H16v10h-4V32H2l8-14H5zM46 10l7 13h-4l7 11h-8v8h-4v-8h-8l7-11h-4z" />
      </svg>
    </>
  ),
}

const STICKER_ART: Partial<Record<NoteStyle['sticker'], ReactNode>> = {
  star: (
    <svg viewBox="0 0 54 54">
      <path d="M27 4l7 15 16 2-12 11 3 16-14-8-14 8 3-16L4 21l16-2z" />
    </svg>
  ),
  sprig: (
    <svg viewBox="0 0 54 54">
      <path className="stem" d="M27 50Q29 28 25 8" />
      <ellipse cx="16" cy="17" rx="10" ry="5" transform="rotate(35 16 17)" />
      <ellipse cx="37" cy="22" rx="10" ry="5" transform="rotate(-35 37 22)" />
      <ellipse cx="17" cy="33" rx="10" ry="5" transform="rotate(35 17 33)" />
      <ellipse cx="39" cy="37" rx="10" ry="5" transform="rotate(-35 39 37)" />
    </svg>
  ),
  heart: (
    <svg viewBox="0 0 54 54">
      <path d="M27 47C4 31 6 9 18 9c5 0 8 4 9 7 1-3 4-7 9-7 12 0 14 22-9 38z" />
    </svg>
  ),
  moon: (
    <svg viewBox="0 0 54 54">
      <path d="M34 5A23 23 0 1 0 50 36 19 19 0 0 1 34 5z" />
    </svg>
  ),
  clip: (
    <svg viewBox="0 0 22 58">
      <path d="M6 16v28a5.500 5.500 0 0 0 11 0V10a4 4 0 0 0-8 0v30" />
    </svg>
  ),
  postmark: (
    <svg viewBox="0 0 120 62">
      <circle cx="31" cy="31" r="28" />
      <circle cx="31" cy="31" r="19" />
      <path d="M60 16q8-6 15 0t15 0 15 0 13-1M62 26q8-6 15 0t15 0 15 0 11-1M62 37q8-6 15 0t15 0 15 0 11-1M60 47q8-6 15 0t15 0 15 0 13-1" />
      <path
        className="mark"
        d="M31 19l3.500 8 8.500 1-6.300 5.800 1.700 8.500-7.400-4.300-7.400 4.300 1.700-8.500L19 28l8.500-1z"
      />
    </svg>
  ),
  coffee: (
    <svg viewBox="0 0 104 104">
      <circle cx="52" cy="52" r="42" />
      <circle cx="53" cy="51" r="37" />
    </svg>
  ),
}

/** The paper and sticker of a note's card. Only decoration: the text lies on top of it. */
export const NotePaper = memo(function NotePaper({
  paper,
  sticker,
  title,
}: Pick<NoteStyle, 'paper' | 'sticker'> & { title: string }) {
  return (
    <>
      {paper !== 'plain' && (
        <span className="note-paper" aria-hidden="true">
          {paper === 'initial' ? (
            <span className="paper-initial">{paperInitial(title)}</span>
          ) : (
            PAPER_ART[paper]
          )}
        </span>
      )}
      {sticker !== 'none' && (
        <span className={`note-sticker sticker-${sticker}`} aria-hidden="true">
          {STICKER_ART[sticker]}
        </span>
      )}
    </>
  )
})
