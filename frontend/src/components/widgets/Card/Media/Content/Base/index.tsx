import { useTranslation } from 'react-i18next'
import { MediaOut } from 'api/schema/media/common'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import IconCaret from 'components/parts/Icon/Caret'
import IconHeart from 'components/parts/Icon/Heart'
import style from './Base.module.scss'

interface Props {
  media: MediaOut
  isSide?: boolean
}

export default function CardMediaContentBase(props: Props): React.JSX.Element {
  const { media, isSide } = props
  const { title, viewCount, likeCount, isLimited, createdAt, channel } = media
  const { name } = channel

  const { t } = useTranslation()
  const { formatTimeAgo } = useDatetime()

  return (
    <div className={cx(style.content_base, isSide && style.side)}>
      <div title={title} className={style.media_title}>
        {title}
      </div>
      <div className={style.channel}>
        {isLimited && <span className={style.limited}>{t('membership.limited')}</span>}
        {name}
      </div>
      <div className={style.stats}>
        <span className={style.stat}>
          <IconCaret size="14" weight="bold" />
          {formatCount(viewCount)}
        </span>
        <span className={style.stat}>
          <IconHeart size="14" type="off" weight="bold" />
          {formatCount(likeCount)}
        </span>
        <time className={style.time}>{formatTimeAgo(createdAt)}</time>
      </div>
    </div>
  )
}
