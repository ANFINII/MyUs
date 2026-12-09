import { MediaOut } from 'api/schema/media/common'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import CountStat from 'components/parts/Count/Stat'
import IconAward from 'components/parts/Icon/Award'
import CardName from 'components/widgets/Card/Name'
import CardTitle from 'components/widgets/Card/Title'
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
      <CardTitle title={title} lines={isSide ? 3 : 2} />
      <CardName className={style.channel}>
        {isLimited && <IconAward size="12" className={style.limited} />}
        <span>{name}</span>
      </CardName>
      <div className={style.stats}>
        <CountStat type="view" count={viewCount} />
        <CountStat type="like" count={likeCount} />
        <time className={style.time}>{formatTimeAgo(createdAt)}</time>
      </div>
    </div>
  )
}
