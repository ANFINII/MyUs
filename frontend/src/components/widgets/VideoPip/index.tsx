import { SyntheticEvent, useCallback } from 'react'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { getVolume } from 'utils/functions/media/common'
import { clearResumeTime, saveResumeTime } from 'utils/functions/media/video'
import { useRouter } from 'components/hooks/useRouter'
import { useVideoPip } from 'components/hooks/useVideoPip'
import { Player } from 'components/widgets/Video/player'
import style from './VideoPip.module.scss'

const VIDEO_DETAIL_PATH = /^\/media\/video\/[^/]+$/

export default function VideoPip(): React.JSX.Element {
  const router = useRouter()
  const { pip, close } = useVideoPip()

  const handleMedia = useCallback(
    (el: HTMLVideoElement | null) => {
      if (!el || !pip) return

      const handleLeave = () => {
        saveResumeTime(pip.ulid, el.currentTime)
        if (el.paused) return close()
        router.push(`/media/video/${pip.ulid}`)
      }

      el.addEventListener('leavepictureinpicture', handleLeave)
      return () => el.removeEventListener('leavepictureinpicture', handleLeave)
    },
    [pip, close, router],
  )

  if (!pip || VIDEO_DETAIL_PATH.test(router.pathname)) return <></>

  const handleLoadedMetadata = async (e: SyntheticEvent<HTMLVideoElement>) => {
    const media = e.currentTarget
    media.volume = getVolume()
    media.currentTime = pip.time
    try {
      await media.play()
      await media.requestPictureInPicture()
    } catch {
      close()
    }
  }

  const handleEnded = () => {
    clearResumeTime(pip.ulid)
    close()
  }

  return (
    <Player>
      <HlsJsVideo key={pip.ulid} ref={handleMedia} src={pip.src} preload="auto" playsInline crossOrigin="anonymous" className={style.video} onLoadedMetadata={handleLoadedMetadata} onEnded={handleEnded} />
    </Player>
  )
}
