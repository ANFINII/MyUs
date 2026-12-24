import { useRef, useState, useSyncExternalStore } from 'react'
import { AudioDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { parseStartTime } from 'utils/functions/media/common'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import PlayMark from 'components/parts/PlayMark'
import Lyric from 'components/widgets/Lyric'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import style from './Detail.module.scss'
import HiresDownload from '../HiresDownload'

interface Props {
  data: AudioDetailsOut
}

export default function AudioDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { lyric, thumbnail, audio, isPurchased, isPublished, hires, product, ...other } = detail

  const router = useRouter()
  const { user } = useUser()
  const { current, audioRef, play, playAt, toggle } = useAudioPlayer()
  const timeRef = useRef(-1)
  const [isLyricView, setIsLyricView] = useState<boolean>(false)

  const isCurrent = current?.ulid === other.ulid

  const subscribeTime = (onChange: () => void) => {
    const element = isCurrent ? audioRef.current : null

    const handleTime = () => {
      timeRef.current = element?.currentTime ?? -1
      onChange()
    }

    timeRef.current = element?.currentTime ?? -1
    element?.addEventListener('timeupdate', handleTime)
    return () => element?.removeEventListener('timeupdate', handleTime)
  }

  const currentTime = useSyncExternalStore(subscribeTime, () => (isCurrent ? timeRef.current : -1))

  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const media = { mediaPath: MediaPath.Audio, ...other }

  const handleLyricView = () => setIsLyricView(!isLyricView)

  const handlePlay = () => {
    if (isCurrent) return toggle()
    const startTime = parseStartTime(String(router.query.t ?? ''))
    if (startTime > 0) return playAt(detail, startTime)
    play([detail], 0)
  }

  const handleSeek = (time: number) => {
    const element = audioRef.current
    if (!isCurrent || !element) return playAt(detail, time)
    element.currentTime = time
    element.play()?.catch(() => {})
  }

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <div className={cx(style.media_detail_audio, isLyricView && style.expand, !lyric && style.no_lyric)}>
          <div className={style.side}>
            <button type="button" className={style.jacket} disabled={audio === ''} onClick={handlePlay}>
              <ExImage src={thumbnail || other.channel.avatar} className={style.thumbnail} />
              {audio !== '' && !isCurrent && <PlayMark className={style.play} />}
            </button>
            <div className={style.actions}>
              {hires && product && <HiresDownload audioUlid={other.ulid} hires={hires} channel={other.channel} product={product} isPurchased={isOwner || isPurchased} />}
              <PlaylistAdd audioUlid={other.ulid} />
            </div>
          </div>
          {lyric && <Lyric lyric={lyric} currentTime={currentTime} isExpand={isLyricView} isPanel onSeek={handleSeek} onExpand={handleLyricView} />}
        </div>
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
