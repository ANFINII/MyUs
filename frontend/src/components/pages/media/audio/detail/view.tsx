import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { AudioDetailsOut } from 'api/schema/media'
import { MediaPath, PlayerColor } from 'utils/constants/enum'
import { playerColorMap } from 'utils/constants/map'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { hiresLabel, isLightPlayer } from 'utils/functions/media/audio'
import { isMemberLocked, parseStartTime } from 'utils/functions/media/common'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import IconPlay from 'components/parts/Icon/Play'
import LightBox from 'components/widgets/LightBox'
import Lyric from 'components/widgets/Lyric'
import MediaDetail from 'components/widgets/Media/Detail'
import MediaDetailCommon from 'components/widgets/Media/Detail/Common'
import MediaDetailPin from 'components/widgets/Media/Detail/Pin'
import Paywall from 'components/widgets/Paywall'
import PlaylistAdd from 'components/widgets/PlaylistAdd'
import style from './Detail.module.scss'
import Hires from '../Hires'

interface Props {
  data: AudioDetailsOut
}

export default function AudioDetail(props: Props): React.JSX.Element {
  const { data } = props
  const { detail, list, series } = data
  const { lyric, thumbnail, audio, isPurchased, isPublished, hires, product, ...other } = detail

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { current, queue, audioRef, play, playAt, toggle } = useAudioPlayer()
  const timeRef = useRef(-1)
  const playingRef = useRef(current?.ulid)
  const [isLyricView, setIsLyricView] = useState<boolean>(false)

  const isCurrent = current?.ulid === other.ulid

  const subscribeAudio = (onChange: () => void) => {
    const element = isCurrent ? audioRef.current : null
    const events = ['timeupdate', 'play', 'pause']

    const handleChange = () => {
      timeRef.current = element?.currentTime ?? -1
      onChange()
    }

    timeRef.current = element?.currentTime ?? -1
    events.forEach((event) => element?.addEventListener(event, handleChange))
    return () => events.forEach((event) => element?.removeEventListener(event, handleChange))
  }

  const currentTime = useSyncExternalStore(subscribeAudio, () => (isCurrent ? timeRef.current : -1))
  const isPlaying = useSyncExternalStore(subscribeAudio, () => isCurrent && audioRef.current?.paused === false)

  const isOwner = user.isActive && user.ulid === other.channel.owner.ulid
  const media = { mediaPath: MediaPath.Audio, ...other }
  const seriesIndex = series.items.findIndex((item) => item.ulid === other.ulid)
  const tracks = seriesIndex >= 0 ? series.items : [detail]

  useEffect(() => {
    const previous = playingRef.current
    playingRef.current = current?.ulid
    if (previous !== other.ulid || !current || current.ulid === other.ulid) return
    if (queue.every((track) => series.items.some((item) => item.ulid === track.ulid))) router.replace(`/media/audio/${current.ulid}`)
  }, [current, queue, series.items, other.ulid, router])

  const handleLyricView = () => setIsLyricView(!isLyricView)

  const handlePlay = () => {
    if (isCurrent) return toggle()
    const startTime = parseStartTime(String(router.query.t ?? ''))
    if (startTime > 0) return playAt(detail, startTime, tracks)
    play(tracks, Math.max(seriesIndex, 0))
  }

  const handleSeek = (time: number) => {
    const element = audioRef.current
    if (!isCurrent || !element) return playAt(detail, time, tracks)
    element.currentTime = time
    element.play()?.catch(() => {})
  }

  return (
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={isPublished} media={media}>
        <MediaDetailPin media={media}>
          <div className={cx(style.media_detail_audio, isLyricView && style.expand, !lyric && style.no_lyric)}>
            <LightBox src={thumbnail || other.channel.avatar} title={other.title} className={style.thumbnail} />
            <div className={style.actions}>
              {audio !== '' && (
                <button
                  type="button"
                  title={isPlaying ? t('player.pause') : t('player.play')}
                  aria-label={isPlaying ? t('player.pause') : t('player.play')}
                  className={cx(style.play, isLightPlayer(user.playerColor) && style.light, user.playerColor === PlayerColor.White && style.white)}
                  style={{ '--player-color': playerColorMap[user.playerColor] } as React.CSSProperties}
                  onClick={handlePlay}
                >
                  <IconPlay size="22" type={isPlaying ? 'pause' : 'play'} className={cx(!isPlaying && style.triangle)} />
                </button>
              )}
              {hires && product && <Hires audioUlid={other.ulid} hires={hires} isPurchased={isOwner || isPurchased} className={style.icon} activeClassName={style.icon_on} />}
              <PlaylistAdd audioUlid={other.ulid} className={style.icon} />
            </div>
            {lyric && (
              <div className={style.lyric}>
                <Lyric lyric={lyric} currentTime={currentTime} isExpand={isLyricView} isPanel onSeek={handleSeek} onExpand={handleLyricView} />
              </div>
            )}
          </div>
        </MediaDetailPin>
        {hires && product && !isOwner && !isPurchased && !isMemberLocked(media) && (
          <Paywall
            kind="hires"
            heading={t('media.audio.hiresTitle')}
            title={other.title}
            labels={[hiresLabel(hires)]}
            modalLabels={[t('media.audio.hiresLabel', { label: hiresLabel(hires) })]}
            channel={other.channel}
            product={product}
            queryKey={queryKeys.mediaAudioAll}
          />
        )}
        <MediaDetailCommon media={media} list={list} series={series} />
      </MediaDetail>
    </Main>
  )
}
