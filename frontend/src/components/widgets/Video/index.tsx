import { useTranslation } from 'react-i18next'
import { I18nProvider } from '@videojs/react'
import { VideoOut } from 'api/schema/media'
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
  seriesItems?: VideoOut[]
  renderBreak?: (onEnd: () => void) => React.ReactNode
  onSelect?: (ulid: string) => void
  onTheater?: () => void
}

export default function VideoPlayer(props: Props): React.JSX.Element {
  const { src, poster, ulid, scene, autoPlay, isAdvertise = false, isTheater = false, seriesItems = [], renderBreak, onSelect, onTheater } = props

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
          seriesItems={seriesItems}
          renderBreak={renderBreak}
          onSelect={onSelect}
          onTheater={onTheater}
        />
      </Player>
    </I18nProvider>
  )
}
