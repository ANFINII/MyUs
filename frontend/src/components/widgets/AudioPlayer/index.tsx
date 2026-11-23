import { useTranslation } from 'react-i18next'
import { I18nProvider } from '@videojs/react'
import { RepeatMode } from 'types/internal/media/common'
import AudioPlayerSkin from './Skin'
import { Player } from './player'

interface Props {
  src: string
  gain?: number
  playbackRate?: number
  autoPlay?: boolean
  isVolumeInline?: boolean
  repeat?: RepeatMode
  audioRef?: React.RefObject<HTMLAudioElement | null>
  className?: string
  onEnded?: () => void
  onRepeat?: () => void
  onTimeUpdate?: (time: number) => void
}

export default function AudioPlayer(props: Props): React.JSX.Element {
  const { i18n } = useTranslation()

  return (
    <I18nProvider locale={i18n.language}>
      <Player>
        <AudioPlayerSkin {...props} />
      </Player>
    </I18nProvider>
  )
}
