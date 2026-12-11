import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BlogOut, ChatOut, ComicOut, AudioOut, PictureOut, VideoOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { MediaPath, UserpageTab } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import Badge from 'components/parts/Badge'
import ExImage from 'components/parts/ExImage'
import IconLayers from 'components/parts/Icon/Layers'
import Link from 'components/parts/Link'
import TextLink from 'components/widgets/TextLink'
import style from './Series.module.scss'

type MediaItem = VideoOut | AudioOut | BlogOut | ComicOut | PictureOut | ChatOut

const LIST_MIN = 3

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

  const [isOpen, setIsOpen] = useState<boolean>(false)

  const handleOpen = () => setIsOpen(!isOpen)

  if (items.length === 0) return <></>

  const index = items.findIndex((item) => item.ulid === ulid)

  return (
    <section className={cx(style.series, className)}>
      <div className={style.header}>
        <Link href={`/userpage/${userUlid}?channel=${channelUlid}&tab=${UserpageTab.Series}`} className={style.label}>
          <Badge label={t('media.series.label')} color="dark" icon={<IconLayers size="14" />} />
        </Link>
        <TextLink href={`/userpage/series/${seriesUlid}`} className={style.title}>{title}</TextLink>
        <span className={style.position}>{`${index + 1} / ${items.length}`}</span>
      </div>
      <ol className={cx(style.list, isOpen && style.open)}>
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
      {items.length > LIST_MIN && (
        <button type="button" className={style.toggle} onClick={handleOpen}>
          {isOpen ? t('action.collapse') : t('action.expand')}
        </button>
      )}
    </section>
  )
}
