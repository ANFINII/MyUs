import { useContext } from 'react'
import { AudioPlayerContext, AudioPlayerContextValue } from 'components/provider/AudioPlayerProvider'

export function useAudioPlayer(): AudioPlayerContextValue {
  const context = useContext(AudioPlayerContext)
  if (!context) throw new Error('useAudioPlayer は AudioPlayerProvider の中で使う')
  return context
}
