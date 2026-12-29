import { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { videoQuery } from 'lib/query/options'
import { MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import { playShort } from 'utils/functions/media/video'
import { useImpression } from 'components/hooks/useImpression'
import ExImage from 'components/parts/ExImage'
import MemberGate from 'components/widgets/MemberGate'
import ShortDetail from '../Detail'
import ShortPlayer from '../Player'
import style from '../Short.module.scss'

const ACTIVE_RATIO = 0.6

interface Props {
  item: { ulid: string; title: string; thumbnail: string }
  isActive: boolean
  isOpen: boolean
  isMuted: boolean
  onMute: (isMuted: boolean) => void
  onActive: (ulid: string) => void
  onOpen: (ulid: string) => void
}

export default function ShortItem(props: Props): React.JSX.Element {
  const { item, isActive, isOpen, isMuted, onMute, onActive, onOpen } = props
  const { ulid, title, thumbnail } = item

  const videoRef = useRef<HTMLVideoElement>(null)
  const isAutoPaused = useRef<boolean>(false)
  const impressionRef = useImpression(MediaType.Video, ulid)
  const { data } = useQuery({ ...videoQuery(ulid), enabled: isActive })
  const detail = data?.detail
  const media = detail && { isLimited: detail.isLimited, channel: detail.channel, mediaUser: detail.mediaUser }
  const isLocked = !!media && isMemberLocked(media)

  const handleObserve = (element: HTMLDivElement | null) => {
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        const media = videoRef.current

        if (entries.some((entry) => entry.intersectionRatio >= ACTIVE_RATIO)) {
          onActive(ulid)
          if (!media || !isAutoPaused.current) return
          isAutoPaused.current = false
          playShort(media, onMute)
          return
        }

        if (!media || media.paused) return
        media.pause()
        isAutoPaused.current = true
      },
      { threshold: ACTIVE_RATIO },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }

  const poster = <ExImage src={thumbnail} title={title} className={style.poster} />

  return (
    <section ref={impressionRef} className={cx(style.item, isOpen && style.open)}>
      <div ref={handleObserve} className={style.stage}>
        {isLocked && media ? (
          <MemberGate media={media}>{poster}</MemberGate>
        ) : isActive && detail ? (
          <ShortPlayer ulid={ulid} src={detail.video} poster={thumbnail} isMuted={isMuted} videoRef={videoRef} onMute={onMute} />
        ) : (
          poster
        )}
        {!isLocked && <p className={style.caption}>{title}</p>}
      </div>
      {detail ? <ShortDetail detail={detail} isOpen={isOpen} onOpen={onOpen} /> : <div className={style.actions} />}
    </section>
  )
}
