import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PlaylistDetailOut } from 'types/internal/playlist'
import { UserPageTab } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { formatCount } from 'utils/functions/media/common'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import IconPlaylist from 'components/parts/Icon/Playlist'
import Link from 'components/parts/Link'
import ShareButton from 'components/widgets/Button/Share'
import Empty from 'components/widgets/Status/Empty'
import style from './Playlist.module.scss'

interface Props {
  data: PlaylistDetailOut
}

export default function UserPagePlaylist(props: Props): React.JSX.Element {
  const { data } = props
  const { ulid, title, description, image, publish, author, audios } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { current, play, playShuffle } = useAudioPlayer()
  const { toast, handleToast } = useToast()
  const { formatNumericDate } = useDatetime()
  const [durations, setDurations] = useState<Record<string, string>>({})

  const handleUserPage = () => router.push({ pathname: `/userpage/${author.ulid}`, query: { tab: UserPageTab.Playlist } })
  const handlePlay = (index: number) => play(audios, index)
  const handlePlayShuffle = () => playShuffle(audios)
  const handleStop = (e: React.MouseEvent) => e.stopPropagation()

  const handleDuration = (audioUlid: string, e: React.SyntheticEvent<HTMLAudioElement>) => {
    const { duration } = e.currentTarget
    if (!isFinite(duration)) return
    setDurations((prev) => ({ ...prev, [audioUlid]: formatTime(duration) }))
  }

  const button = <Button color="purple" size="s" name={t('setting.mypage.userpage')} onClick={handleUserPage} />

  return (
    <Main title="Playlist" type="table" toast={toast} isFooter={false} button={button}>
      <section className={style.header}>
        <div className={style.thumbnail_box}>{image ? <ExImage src={image} className={style.thumbnail} /> : <IconPlaylist size="48" className={style.icon} />}</div>
        <div className={style.info}>
          <div className={style.heading}>
            <div className={style.meta}>
              <AvatarLink size="s" src={author.avatar} ulid={author.ulid} title={author.nickname} />
              <span>{t('playlist.count', { count: audios.length })}</span>
              <span>{publish ? t('playlist.public') : t('playlist.private')}</span>
            </div>
            <h2 className={style.title}>{title}</h2>
            {description && <p className={style.description}>{description}</p>}
          </div>
          <div className={style.actions}>
            <Button name={t('playlist.playAll')} color="blue" size="s" disabled={audios.length === 0} onClick={() => handlePlay(0)} />
            <Button name={t('playlist.playShuffle')} color="purple" size="s" disabled={audios.length === 0} onClick={handlePlayShuffle} />
            {publish && <ShareButton path={`/userpage/playlist/${ulid}`} handleToast={handleToast} />}
          </div>
        </div>
      </section>

      {audios.length > 0 ? (
        <div className={style.list}>
          <div className={cx(style.row, style.list_header)}>
            <span className={style.index}>#</span>
            <span className={style.header_title}>{t('playlist.title')}</span>
            <div className={style.columns}>
              <span className={style.read}>{t('playlist.play')}</span>
              <span className={style.date}>{t('playlist.publishDate')}</span>
              <span className={style.duration}>{t('playlist.duration')}</span>
              <span className={style.header_detail}>{t('playlist.detail')}</span>
            </div>
          </div>
          <ul>
            {audios.map((audio, index) => (
              <li key={audio.ulid} className={cx(style.row, style.item, current?.ulid === audio.ulid && style.current)} onClick={() => handlePlay(index)}>
                <span className={style.index}>{String(index + 1).padStart(3, '0')}</span>
                <ExImage src={audio.image || audio.channel.avatar} className={style.item_thumbnail} />
                <div className={style.item_text}>
                  <div className={style.item_title}>{audio.title}</div>
                  <div className={style.item_channel}>{audio.channel.name}</div>
                </div>
                <div className={style.columns}>
                  <span className={style.read}>{formatCount(audio.read)}</span>
                  <time className={style.date}>{formatNumericDate(audio.publishAt)}</time>
                  <span className={style.duration}>{durations[audio.ulid]}</span>
                  <span className={style.detail} onClick={handleStop}>
                    <Link href={`/media/audio/${audio.ulid}`} className={style.detail_link}>
                      <IconArrow size="16" type="external" />
                    </Link>
                  </span>
                </div>
                <audio src={audio.audio} preload="metadata" onLoadedMetadata={(e) => handleDuration(audio.ulid, e)} hidden />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty content={t('playlist.emptyAudio')} />
      )}
    </Main>
  )
}
