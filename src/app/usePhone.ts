import { useSyncExternalStore } from 'react'

/** The width at which the stylesheets switch to the phone layout. */
const PHONE_WIDTH = '(max-width: 760px)'

export const isPhone = () => window.matchMedia(PHONE_WIDTH).matches

const subscribe = (listener: () => void) => {
  const query = window.matchMedia(PHONE_WIDTH)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** For parts whose content differs on phones; anything that only looks different is left to CSS. */
export const usePhone = () => useSyncExternalStore(subscribe, isPhone)
