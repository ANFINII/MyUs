import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import { UserMe } from 'types/internal/user'
import { useDatetime } from 'components/hooks/useDatetime'
import CountLike from 'components/parts/Count/Like'
import IconCaret from 'components/parts/Icon/Caret'
import IconChat from 'components/parts/Icon/Chat'
import IconDocument from 'components/parts/Icon/Document'
import IconPerson from 'components/parts/Icon/Person'
import HStack from 'components/parts/Stack/Horizontal'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetail
  user: UserMe
  onContent: () => void
  onLike: () => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, user, onContent, onLike } = props

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()

  return (
    <div className={style.chat_section_header}>
      <div className={style.content_toggle} onClick={onContent}>
        <IconDocument size="16" className={style.content_icon} />
        <h1 title={detail.title}>{detail.title}</h1>
      </div>

      <div className={style.media_detail_aria}>
        <HStack gap="4">
          <HStack gap="4" className="rgb100">
            <IconCaret size="14" />
            <span>{detail.read.toLocaleString()}</span>
          </HStack>
          <HStack gap="4" className="rgb100">
            <IconPerson size="14" type="base" />
            <span>{detail.joined.toLocaleString()}</span>
          </HStack>
          <HStack gap="4" className="rgb100">
            <IconChat size="14" />
            <span>{detail.thread.toLocaleString()}</span>
          </HStack>
          <HStack gap="4" className="rgb100">
            <CountLike isLike={detail.mediaUser.isLike} disable={!user.isActive} size="14" count={detail.like} onClick={onLike} />
          </HStack>
          <HStack gap="4" className="rgb100">
            <time>{detail.period !== undefined ? t('message.period', { datetime: formatDatetime(detail.period) }) : t('message.noPeriod')}</time>
          </HStack>
        </HStack>
      </div>
    </div>
  )
}
