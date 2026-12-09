import { ChangeEvent, useRef, useState } from 'react'
import { RepeatMode } from 'types/internal/media/common'
import { AudioDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import SpeedControl from 'components/parts/SpeedControl'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import AudioPlayer from 'components/widgets/AudioPlayer'
import Lyric from 'components/widgets/Lyric'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import PaywallMembership from 'components/widgets/Paywall/Membership'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import style from './Detail.module.scss'
import HiresDownload from '../HiresDownload'

interface Props {
  data: AudioDetailsOut
}

export default function AudioDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { lyric, thumbnail, audio, gain, isPurchased, isPublished, hires, product, ...other } = detail

  const { user } = useUser()
  const [speed, setSpeed] = useState<number>(1)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [isLyricView, setIsLyricView] = useState<boolean>(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')
  const audioRef = useRef<HTMLAudioElement>(null)

  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const isMemberLocked = other.isLimited && !other.mediaUser.isMember

  const handleSpeed = (e: ChangeEvent<HTMLInputElement>) => setSpeed(Number(e.target.value))
  const handleLyricView = () => setIsLyricView(!isLyricView)
  const handleRepeat = () => setRepeat(repeat === 'off' ? 'one' : 'off')

  const handleSeek = (time: number) => {
    const element = audioRef.current
    if (!element) return
    element.currentTime = time
    element.play()?.catch(() => {})
  }

  return (
    <Main metaTitle="Audio">
      <MediaDetail isPublished={isPublished}>
        <div className={style.media_detail_audio}>
          <div className={style.thumbnail_box}>
            <ExImage src={thumbnail || other.channel.avatar} className={style.thumbnail} />
          </div>
          <VStack gap="6" className={style.controls}>
            {!isMemberLocked && <AudioPlayer src={audio} ulid={other.ulid} gain={gain} playbackRate={speed} isVolumeInline repeat={repeat} audioRef={audioRef} onTimeUpdate={setCurrentTime} onRepeat={handleRepeat} />}
            <HStack justify="between">
              <SpeedControl value={speed} onChange={handleSpeed} className={style.speed} />
              <div className={style.actions}>
                {hires && product && !isMemberLocked && <HiresDownload audioUlid={other.ulid} hires={hires} product={product} isPurchased={isOwner || isPurchased} />}
                <PlaylistAdd audioUlid={other.ulid} />
              </div>
            </HStack>
          </VStack>
        </div>
        {isMemberLocked && <PaywallMembership channelUlid={other.channel.ulid} />}
        {lyric && (
          <Lyric lyric={lyric} currentTime={currentTime} isExpand={isLyricView} onSeek={handleSeek} onExpand={handleLyricView} />
        )}
        <MediaDetailCommon media={{ mediaPath: MediaPath.Audio, ...other }} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
