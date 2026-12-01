import { useContext } from 'react'
import { VideoPipContext, VideoPipContextValue } from 'components/provider/VideoPipProvider'

export function useVideoPip(): VideoPipContextValue {
  const context = useContext(VideoPipContext)
  if (!context) throw new Error('useVideoPip は VideoPipProvider の中で使う')
  return context
}
