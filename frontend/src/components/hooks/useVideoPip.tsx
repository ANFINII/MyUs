import { useContext } from 'react'
import { VideoPipContext, VideoPipContextType } from 'components/provider/VideoPipProvider'

export function useVideoPip(): VideoPipContextType {
  const context = useContext(VideoPipContext)
  if (!context) throw new Error('useVideoPip は VideoPipProvider の中で使う')
  return context
}
