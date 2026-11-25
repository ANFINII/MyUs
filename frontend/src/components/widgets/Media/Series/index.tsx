import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Blog, Chat, Comic, MediaSeries, Audio, Picture, Video } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatTime } from 'utils/functions/datetime'
import { formatCount } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import ExImage from 'components/parts/ExImage'
import IconCaret from 'components/parts/Icon/Caret'
import Link from 'components/parts/Link'
import style from './Series.module.scss'

type MediaItem = Video | Audio | Blog | Comic | Picture | Chat

const thumbnail = (item: MediaItem): string => ('image' in item && item.image) || item.channel.avatar

const source = (item: MediaItem): string => ('convert' in item && item.convert) || ('audio' in item && item.audio) || ''

interface Props {
  series: MediaSeries<MediaItem>
  ulid: string
  mediaPath: MediaPath
  className?: string
}

export default function MediaDetailSeries(props: Props): React.JSX.Element {
  const { series, ulid, mediaPath, className } = props
  const { title, items } = series

  const { t } = useTranslation()
  const { formatNumericDate } = useDatetime()
  const [durations, setDurations] = useState<Record<string, string>>({})

  const handleDuration = (itemUlid: string, e: React.SyntheticEvent<HTMLMediaElement>) => {
    const { duration } = e.currentTarget
    if (!isFinite(duration)) return
    setDurations((prev) => ({ ...prev, [itemUlid]: formatTime(duration) }))
  }

  if (items.length === 0) return <></>

  const index = items.findIndex((item) => item.ulid === ulid)
  const isDuration = mediaPath === MediaPath.Video || mediaPath === MediaPath.Audio

  return (
    <section className={cx(style.series, className)}>
      <div className={style.header}>
        <span className={style.label}>{t('media.series.label')}</span>
        <span className={style.title}>{title}</span>
        <span className={style.position}>{`${index + 1} / ${items.length}`}</span>
      </div>
      <ol className={style.list}>
        {items.map((item, i) => (
          <li key={item.ulid}>
            <Link href={`/media/${mediaPath}/${item.ulid}`} className={cx(style.item, item.ulid === ulid && style.current)}>
              <span className={style.index}>{i + 1}</span>
              <ExImage src={thumbnail(item)} className={style.thumbnail} />
              <span className={style.item_title}>{item.title}</span>
              <span className={style.read}>
                <IconCaret size="12" />
                {formatCount(item.read)}
              </span>
              <time className={style.date}>{formatNumericDate(item.publishAt)}</time>
              {isDuration && <span className={style.duration}>{durations[item.ulid]}</span>}
              {mediaPath === MediaPath.Video && <video src={source(item)} preload="metadata" onLoadedMetadata={(e) => handleDuration(item.ulid, e)} hidden />}
              {mediaPath === MediaPath.Audio && <audio src={source(item)} preload="metadata" onLoadedMetadata={(e) => handleDuration(item.ulid, e)} hidden />}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
