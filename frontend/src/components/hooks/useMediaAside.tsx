import { useContext } from 'react'
import { MediaAsideContext, MediaAsideContextValue } from 'components/provider/MediaAsideProvider'

export function useMediaAside(): MediaAsideContextValue {
  const context = useContext(MediaAsideContext)
  if (!context) throw new Error('useMediaAside は MediaAsideProvider の中で使う')
  return context
}
