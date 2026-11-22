import { useTranslation } from 'react-i18next'
import { Media } from 'types/internal/media/output'
import { formatCount } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import IconCaret from 'components/parts/Icon/Caret'
import IconHand from 'components/parts/Icon/Hand'
import style from './ContentBase.module.scss'

interface Props {
  media: Media
}

export default function CardMediaContentBase(props: Props): React.JSX.Element {
  const { media } = props
  const { title, read, like, created, channel } = media
  const { name } = channel

  const { i18n } = useTranslation()
  const { formatTimeAgo } = useDatetime()

  return (
    <div className={style.content_base}>
      <div title={title} className={style.media_title}>
        {title}
      </div>
      <div className={style.channel}>{name}</div>
      <div className={style.stats}>
        <span className={style.stat}>
          <IconCaret size="14" />
          {formatCount(read, i18n.language)}
        </span>
        <span className={style.stat}>
          <IconHand size="14" type="off" />
          {like}
        </span>
        <time className={style.time}>{formatTimeAgo(created)}</time>
      </div>
    </div>
  )
}
