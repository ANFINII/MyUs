import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PlaylistDetailOut } from 'api/schema/media/collection/playlist'
import { UserpageTab } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { formatCount } from 'utils/functions/media/common'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import ButtonLink from 'components/parts/Button/Link'
import ExImage from 'components/parts/ExImage'
import IconPlaylist from 'components/parts/Icon/Playlist'
import ShareButton from 'components/widgets/Button/Share'
import Empty from 'components/widgets/Status/Empty'
import style from '../Collection.module.scss'

interface Props {
  data: PlaylistDetailOut
}

export default function UserpagePlaylist(props: Props): React.JSX.Element {
  const { data } = props
  const { ulid, title, description, thumbnail, isPublished, author, audios } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { current, play, playShuffle } = useAudioPlayer()
  const { formatNumericDate } = useDatetime()
  const [durations, setDurations] = useState<Record<string, string>>({})

  const handleUserpage = () => router.push({ pathname: `/userpage/${author.ulid}`, query: { tab: UserpageTab.Playlist } })
  const handlePlay = (index: number) => play(audios, index, ulid)
  const handlePlayShuffle = () => playShuffle(audios, ulid)
  const handleStop = (e: React.MouseEvent) => e.stopPropagation()

  const handleDuration = (audioUlid: string, e: React.SyntheticEvent<HTMLAudioElement>) => {
    const { duration } = e.currentTarget
    if (!isFinite(duration)) return
    setDurations((prev) => ({ ...prev, [audioUlid]: formatTime(duration) }))
  }

  const button = <Button color="purple" size="s" name={t('setting.mypage.userpage')} onClick={handleUserpage} />

  return (
    <Main title="Playlist" type="table" isFooter={false} button={button}>
      <section className={style.header}>
        <div className={style.thumbnail_box}>{thumbnail ? <ExImage src={thumbnail} className={style.thumbnail} /> : <IconPlaylist size="48" className={style.icon} />}</div>
        <div className={style.info}>
          <div className={style.heading}>
            <div className={style.meta}>
              <AvatarLink size="s" src={author.avatar} ulid={author.ulid} title={author.nickname} />
              <span>{t('playlist.count', { count: audios.length })}</span>
              <span>{isPublished ? t('playlist.public') : t('playlist.private')}</span>
            </div>
            <h2 className={style.title}>{title}</h2>
            {description && <p className={style.description}>{description}</p>}
          </div>
          <div className={style.actions}>
            <Button name={t('playlist.playAll')} color="blue" size="s" disabled={audios.length === 0} onClick={() => handlePlay(0)} />
            <Button name={t('playlist.playShuffle')} color="purple" size="s" disabled={audios.length === 0} onClick={handlePlayShuffle} />
            {isPublished && <ShareButton path={`/userpage/playlist/${ulid}`} title={metaTitle(`/userpage/playlist/${ulid}`, { title, owner: author.nickname })} />}
          </div>
        </div>
      </section>

      {audios.length > 0 ? (
        <div className={style.list}>
          <div className={cx(style.row, style.list_header)}>
            <span className={style.index}>#</span>
            <span className={style.header_title}>{t('playlist.title')}</span>
            <div className={style.columns}>
              <span className={style.duration}>{t('playlist.duration')}</span>
              <span className={style.view}>{t('manage.table.view')}</span>
              <span className={style.header_detail}>{t('playlist.detail')}</span>
              <span className={style.date}>{t('playlist.publishDate')}</span>
            </div>
          </div>
          <ul>
            {audios.map((audio, index) => (
              <li key={audio.ulid} className={cx(style.row, style.item, current?.ulid === audio.ulid && style.current)} onClick={() => handlePlay(index)}>
                <span className={style.index}>{String(index + 1).padStart(3, '0')}</span>
                <ExImage src={audio.thumbnail || audio.channel.avatar} className={style.item_thumbnail} />
                <div className={style.item_text}>
                  <div className={style.item_title}>{audio.title}</div>
                  <div className={style.item_channel}>{audio.channel.name}</div>
                </div>
                <div className={style.columns}>
                  <span className={style.duration}>{durations[audio.ulid]}</span>
                  <span className={style.view}>{formatCount(audio.viewCount)}</span>
                  <span className={style.detail} onClick={handleStop}>
                    <ButtonLink href={`/media/audio/${audio.ulid}`} background="blue" />
                  </span>
                  <time className={style.date}>{formatNumericDate(audio.publishedAt)}</time>
                </div>
                {audio.audio !== '' && <audio src={audio.audio} preload="metadata" onLoadedMetadata={(e) => handleDuration(audio.ulid, e)} hidden />}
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
