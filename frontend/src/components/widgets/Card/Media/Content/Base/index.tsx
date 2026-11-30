import { useTranslation } from 'react-i18next'
import { MediaOut } from 'types/internal/media/output'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import IconCaret from 'components/parts/Icon/Caret'
import IconHand from 'components/parts/Icon/Hand'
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
          <IconCaret size="14" />
          {formatCount(viewCount)}
        </span>
        <span className={style.stat}>
          <IconHand size="14" type="off" />
          {formatCount(likeCount)}
        </span>
        <time className={style.time}>{formatTimeAgo(createdAt)}</time>
      </div>
    </div>
  )
}
