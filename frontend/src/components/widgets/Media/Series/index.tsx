import { useTranslation } from 'react-i18next'
import { BlogOut, ChatOut, ComicOut, AudioOut, PictureOut, VideoOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath, UserpageTab } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import TextLink from 'components/widgets/TextLink'
import style from './Series.module.scss'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut | ChatOut

const thumbnail = (item: MediaItem): string => ('thumbnail' in item && item.thumbnail) || item.channel.avatar

interface Props {
  series: MediaSeriesOut<MediaItem>
  mediaPath: MediaPath
  ulid: string
  userUlid: string
  channelUlid: string
  className?: string
}

export default function MediaDetailSeries(props: Props): React.JSX.Element {
  const { series, mediaPath, ulid, userUlid, channelUlid, className } = props
  const { ulid: seriesUlid, title, items } = series

  const { t } = useTranslation()

  if (items.length === 0) return <></>

  const index = items.findIndex((item) => item.ulid === ulid)

  return (
    <section className={cx(style.series, className)}>
      <div className={style.header}>
        <TextLink href={`/userpage/${userUlid}?channel=${channelUlid}&tab=${UserpageTab.Series}`} className={style.label}>{t('media.series.label')}</TextLink>
        <Link href={`/userpage/series/${seriesUlid}`} className={style.title}>{title}</Link>
        <span className={style.position}>{`${index + 1} / ${items.length}`}</span>
      </div>
      <ol className={style.list}>
        {items.map((item, i) => (
          <li key={item.ulid}>
            <Link href={`/media/${mediaPath}/${item.ulid}`} className={cx(style.item, item.ulid === ulid && style.current)}>
              <span className={style.index}>{i + 1}</span>
              <ExImage src={thumbnail(item)} className={style.thumbnail} />
              <span className={style.item_title}>{item.title}</span>
              <span className={style.view}>{formatCount(item.viewCount)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
