import { useState } from 'react'
import { Container } from '@videojs/react'
import { HlsJsVideo, HlsSource } from '@videojs/react/media/hlsjs-video'
import { Player } from 'components/widgets/Video/player'
import style from '../Live.module.scss'

const HLS_CONFIG = { liveSyncDuration: 3, liveMaxLatencyDuration: 8, maxLiveSyncPlaybackRate: 1.2 }

interface Props {
  url: string
  poster: string
}

export default function LivePlayer(props: Props): React.JSX.Element {
  const { url, poster } = props

  const [source] = useState<HlsSource>(() => ({ src: url, engine: { hlsJs: HLS_CONFIG } }))

  return (
    <Player>
      <Container className={style.player}>
        <HlsJsVideo source={source} poster={poster} autoPlay muted controls playsInline className={style.video} />
      </Container>
    </Player>
  )
}
