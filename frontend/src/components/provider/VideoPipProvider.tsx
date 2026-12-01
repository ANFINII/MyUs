import { useState, createContext, useCallback } from 'react'

export interface VideoPip {
  ulid: string
  src: string
  time: number
}

export interface VideoPipContextValue {
  pip: VideoPip | undefined
  open: (pip: VideoPip) => void
  close: () => void
}

export const VideoPipContext = createContext<VideoPipContextValue | undefined>(undefined)

interface Props {
  children: React.ReactNode
}

export function VideoPipProvider(props: Props): React.JSX.Element {
  const { children } = props

  const [pip, setPip] = useState<VideoPip>()

  const open = useCallback((next: VideoPip) => setPip(next), [])

  const close = useCallback(() => setPip(undefined), [])

  const value = { pip, open, close }
  return <VideoPipContext.Provider value={value}>{children}</VideoPipContext.Provider>
}
