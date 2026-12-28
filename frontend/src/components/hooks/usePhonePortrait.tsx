import { useSyncExternalStore } from 'react'

const PHONE_PORTRAIT_QUERY = '(max-width: 760px) and (orientation: portrait) and (pointer: coarse)'

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(PHONE_PORTRAIT_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function usePhonePortrait(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(PHONE_PORTRAIT_QUERY).matches)
}
