import { Chat } from 'types/internal/media/output'
import { useDatetime } from 'components/hooks/useDatetime'
import IconCaret from 'components/parts/Icon/Caret'
import IconChat from 'components/parts/Icon/Chat'
import IconHand from 'components/parts/Icon/Hand'
import IconPerson from 'components/parts/Icon/Person'
import style from '../ContentBase.module.scss'

interface Props {
  media: Chat
}

export default function CardChatMediaContentBase(props: Props): React.JSX.Element {
  const { media } = props
  const { title, read, like, joined, thread, created, channel } = media
  const { name } = channel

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
          {read}
        </span>
        <span className={style.stat}>
          <IconHand size="14" type="off" />
          {like}
        </span>
        <span className={style.stat}>
          <IconPerson size="14" type="base" />
          {joined}
        </span>
        <span className={style.stat}>
          <IconChat size="14" />
          {thread}
        </span>
        <time className={style.time}>{formatTimeAgo(created)}</time>
      </div>
    </div>
  )
}
