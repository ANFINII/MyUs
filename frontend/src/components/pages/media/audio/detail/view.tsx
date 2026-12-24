import { ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RepeatMode } from 'types/internal/media/common'
import { AudioDetailsOut } from 'api/schema/media'
import { MediaPath } from 'utils/constants/enum'
import { audioBarColorMap } from 'utils/constants/map'
import { metaTitle } from 'utils/functions/common'
import { hiresLabel } from 'utils/functions/media/audio'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import SpeedControl from 'components/parts/SpeedControl'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import AudioPlayer from 'components/widgets/AudioPlayer'
import HiresToggle from 'components/widgets/HiresToggle'
import Lyric from 'components/widgets/Lyric'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaDetailPin from 'components/widgets/Media/Detail/Pin'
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

  const { t } = useTranslation()
  const { user } = useUser()
  const { isHires } = useAudioPlayer()
  const [speed, setSpeed] = useState<number>(1)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [isLyricView, setIsLyricView] = useState<boolean>(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')
  const audioRef = useRef<HTMLAudioElement>(null)

  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const isPlayable = !!hires && (isOwner || isPurchased) && audio !== ''
  const media = { mediaPath: MediaPath.Audio, ...other }

  const handleLyricView = () => setIsLyricView(!isLyricView)
  const handleRepeat = () => setRepeat(repeat === 'off' ? 'one' : 'off')
  const handleSpeed = (e: ChangeEvent<HTMLInputElement>) => setSpeed(Number(e.target.value))

  const handleSeek = (time: number) => {
    const element = audioRef.current
    if (!element) return
    element.currentTime = time
    element.play()?.catch(() => {})
  }

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <MediaDetailPin media={media}>
          <div className={style.media_detail_audio}>
            <div className={style.thumbnail_box}>
              <ExImage src={thumbnail || other.channel.avatar} className={style.thumbnail} />
            </div>
            <VStack gap="6" className={style.controls}>
              <AudioPlayer key={other.ulid} src={audio} ulid={other.ulid} gain={gain} playbackRate={speed} isVolumeInline isHires={isPlayable && isHires} repeat={repeat} audioRef={audioRef} isMain onRepeat={handleRepeat} onTimeUpdate={setCurrentTime} />
              <HStack justify="between">
                <SpeedControl value={speed} color={audioBarColorMap[user.audioBarColor]} className={style.speed} onChange={handleSpeed} />
                <div className={style.actions}>
                  {isPlayable && <HiresToggle size="20" label={isHires ? hiresLabel(hires) : t('player.standard')} />}
                  {hires && product && <HiresDownload audioUlid={other.ulid} hires={hires} channel={other.channel} product={product} isPurchased={isOwner || isPurchased} />}
                  <PlaylistAdd audioUlid={other.ulid} />
                </div>
              </HStack>
            </VStack>
          </div>
        </MediaDetailPin>
        {lyric && (
          <Lyric lyric={lyric} currentTime={currentTime} isExpand={isLyricView} onSeek={handleSeek} onExpand={handleLyricView} />
        )}
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
