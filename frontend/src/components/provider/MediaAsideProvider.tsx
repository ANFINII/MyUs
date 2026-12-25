import { useState, createContext, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { getIsMediaAside, saveIsMediaAside } from 'utils/functions/common'

const WIDE_QUERY = '(min-width: 1100px)'

export interface MediaAsideContextValue {
  isWide: boolean
  isAside: boolean
  handleAside: () => void
}

export const MediaAsideContext = createContext<MediaAsideContextValue | undefined>(undefined)

const subscribeWide = (onChange: () => void) => {
  const media = window.matchMedia(WIDE_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

interface Props {
  children: React.ReactNode
}

export function MediaAsideProvider(props: Props): React.JSX.Element {
  const { children } = props

  const isWide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches)
  const [isOpen, setIsOpen] = useState<boolean>(getIsMediaAside)

  const handleAside = () => {
    saveIsMediaAside(!isOpen)
    if (!document.startViewTransition) return setIsOpen(!isOpen)
    const transition = document.startViewTransition(() => flushSync(() => setIsOpen(!isOpen)))
    transition.ready.catch(() => {})
  }

  const value = { isWide, isAside: isWide && isOpen, handleAside }
  return <MediaAsideContext.Provider value={value}>{children}</MediaAsideContext.Provider>
}
