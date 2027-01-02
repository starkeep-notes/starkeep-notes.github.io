export const themes = ['sticker', 'quiet', 'dark', 'sealed-desk', 'tailored'] as const
export type Theme = (typeof themes)[number]
export const themeLabels: Record<Theme, string> = {
  sticker: 'Sticker',
  quiet: 'Quiet minimal',
  dark: 'Dark ink',
  'sealed-desk': 'Sealed desk',
  tailored: 'Tailored',
}
