import { useTranslation } from 'react-i18next'
import { I18nProvider } from '@videojs/react'
import VideoSkin from './Skin'
import { Player } from './player'

interface Props {
  src: string
  poster: string
  ulid: string
  scene: string
  autoPlay: boolean
  isAdvertise?: boolean
  isTheater?: boolean
  renderBreak?: (onEnd: () => void) => React.ReactNode
  onTheater?: () => void
}

export default function VideoPlayer(props: Props): React.JSX.Element {
  const { src, poster, ulid, scene, autoPlay, isAdvertise = false, isTheater = false, renderBreak, onTheater } = props

  const { i18n } = useTranslation()

  return (
    <I18nProvider locale={i18n.language}>
      <Player defaultPlaybackRates={[2, 1.75, 1.5, 1.25, 1, 0.75, 0.5]}>
        <VideoSkin
          src={src}
          poster={poster}
          ulid={ulid}
          scene={scene}
          autoPlay={autoPlay}
          isAdvertise={isAdvertise}
          isTheater={isTheater}
          renderBreak={renderBreak}
          onTheater={onTheater}
        />
      </Player>
    </I18nProvider>
  )
}
