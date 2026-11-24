import { useTranslation } from 'react-i18next'
import { Chat, ChatDetail, Hashtag, MediaSeries } from 'types/internal/media/output'
import { UserMe } from 'types/internal/user'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import CountLike from 'components/parts/Count/Like'
import Divide from 'components/parts/Divide'
import IconCaret from 'components/parts/Icon/Caret'
import IconChat from 'components/parts/Icon/Chat'
import IconCross from 'components/parts/Icon/Cross'
import IconPerson from 'components/parts/Icon/Person'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import Advertise from 'components/widgets/Advertise'
import Hashtags from 'components/widgets/Media/Hashtags'
import MediaDetailSeries from 'components/widgets/Media/Series'
import ProfileInfo from 'components/widgets/ProfileInfo'
import SubscribeButton from 'components/widgets/SubscribeButton'
import View from 'components/widgets/View'
import style from './SectionContent.module.scss'

interface Props {
  detail: ChatDetail
  user: UserMe
  series: MediaSeries<Chat>
  subscribeCount: number
  isContent: boolean
  isContentExpand: boolean
  isFollowDisable: boolean
  isOwner: boolean
  onModal: () => void
  onLike: () => void
  onSubscribe: () => void
  onContentExpand: () => void
  onHashtags: (hashtags: Hashtag[]) => void
  onToast: (content: string, isError: boolean) => void
  onClose: () => void
}

export default function SectionContent(props: Props): React.JSX.Element {
  const { detail, user, series, subscribeCount, isContent, isContentExpand, isFollowDisable, isOwner, onModal, onLike, onSubscribe, onContentExpand, onHashtags, onToast, onClose } = props
  const { ulid, title, content, read, joined, thread, like, created, period, channel, hashtags, mediaUser } = detail

  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()

  return (
    <div className={cx(style.content, isContent && style.active)}>
      <div className={style.header}>
        <h2 title={title} className={style.title}>
          {title}
        </h2>
        <button type="button" className={style.close} onClick={onClose}>
          <IconCross size="25" />
        </button>
      </div>
      <div className={style.body}>
        <div className={style.left}>
          <VStack gap="4">
            <HStack gap="4" className={style.dates}>
              <time>{formatDatetime(created)}</time>
              <span>・</span>
              <span>{period ? t('message.period', { datetime: formatDatetime(period) }) : t('message.noPeriod')}</span>
            </HStack>
            <HStack gap="4" className={style.counts}>
              <HStack gap="2">
                <IconCaret size="14" />
                <span>{read.toLocaleString()}</span>
              </HStack>
              <HStack gap="2">
                <IconPerson size="14" type="base" />
                <span>{joined.toLocaleString()}</span>
              </HStack>
              <HStack gap="2">
                <IconChat size="14" />
                <span>{thread.toLocaleString()}</span>
              </HStack>
              <CountLike isLike={mediaUser.isLike} disable={!user.isActive} size="14" count={like} onClick={onLike} />
            </HStack>
            <Hashtags hashtags={hashtags} mediaPath={MediaPath.Chat} mediaUlid={ulid} isOwner={isOwner} onUpdate={onHashtags} onToast={onToast} />
          </VStack>
          <Divide />
          <HStack gap="4" justify="between">
            <ProfileInfo avatar={channel.avatar} ulid={channel.ownerUlid} name={channel.name} countLabel={t('count.subscribers')} count={subscribeCount} />
            <div className={style.subscribe}>
              <SubscribeButton isSubscribe={mediaUser.isSubscribe} disabled={isFollowDisable} onModal={onModal} onSubscribe={onSubscribe} />
            </div>
          </HStack>
          <div className={style.content_detail}>
            <View isView={isContentExpand} onView={onContentExpand} content={isContentExpand ? t('view.collapse') : t('view.expand')}>
              <div className={cx(style.content_body, isContentExpand && style.active)}>
                <p>{content}</p>
              </div>
            </View>
          </div>
        </div>
        <div className={style.right}>
          <Advertise userUlid={channel.ownerUlid} channelName={channel.name} isLarge />
          <MediaDetailSeries series={series} ulid={ulid} mediaPath={MediaPath.Chat} className={style.series} />
        </div>
      </div>
    </div>
  )
}
