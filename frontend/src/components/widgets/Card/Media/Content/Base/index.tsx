import { MediaOut } from 'api/schema/media/common'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import CountStat from 'components/parts/Count/Stat'
import IconAward from 'components/parts/Icon/Award'
import style from './Base.module.scss'

interface Props {
  media: MediaOut
  isSide?: boolean
}

export default function CardMediaContentBase(props: Props): React.JSX.Element {
  const { media, isSide } = props
  const { title, viewCount, likeCount, isLimited, createdAt, channel } = media
  const { name } = channel

  const { formatTimeAgo } = useDatetime()

  return (
    <div className={cx(style.content_base, isSide && style.side)}>
      <div title={title} className={style.media_title}>
        {title}
      </div>
      <div className={style.channel}>
        {isLimited && <IconAward size="12" className={style.limited} />}
        <span>{name}</span>
      </div>
      <div className={style.stats}>
        <CountStat type="view" count={viewCount} />
        <CountStat type="like" count={likeCount} />
        <time className={style.time}>{formatTimeAgo(createdAt)}</time>
      </div>
    </div>
  )
}
