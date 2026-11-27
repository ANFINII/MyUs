import { useTranslation } from 'react-i18next'
import { SubscribeOut } from 'types/internal/channel'
import { Hashtag } from 'types/internal/hashtag'
import { Chat, ChatDetail, MediaSeries } from 'types/internal/media/output'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import { useUser } from 'components/hooks/useUser'
import ButtonClose from 'components/parts/Button/Close'
import CountLike from 'components/parts/Count/Like'
import Divide from 'components/parts/Divide'
import IconCaret from 'components/parts/Icon/Caret'
import IconChat from 'components/parts/Icon/Chat'
import IconPerson from 'components/parts/Icon/Person'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import Advertise from 'components/widgets/Advertise'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import MediaDescription from 'components/widgets/Media/Description'
import Hashtags from 'components/widgets/Media/Hashtags'
import MediaRelation from 'components/widgets/Media/Relation'
import MediaDetailSeries from 'components/widgets/Media/Series'
import ProfileInfo from 'components/widgets/ProfileInfo'
import style from './SectionContent.module.scss'

interface Props {
  detail: ChatDetail
  series: MediaSeries<Chat>
  subscriberCount: number
  isContent: boolean
  isContentExpand: boolean
  isFollowDisable: boolean
  isOwner: boolean
  onLike: () => void
  onSubscribe: (data: SubscribeOut) => void
  onContentExpand: () => void
  onHashtags: (hashtags: Hashtag[]) => void
  onClose: () => void
}

export default function SectionContent(props: Props): React.JSX.Element {
  const { detail, series, subscriberCount, isContent, isContentExpand, isFollowDisable, isOwner, onLike, onSubscribe, onContentExpand, onHashtags, onClose } = props
  const { ulid, title, content, viewCount, joined, thread, likeCount, publishedAt, endsOn, expiresAt, channel, hashtags, mediaUser } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { formatDatetime, formatNumericDate } = useDatetime()

  return (
    <div className={cx(style.content, isContent && style.active)}>
      <div className={style.header}>
        <h2 title={title} className={style.title}>
          {title}
        </h2>
        <ButtonClose onClick={onClose} />
      </div>
      <div className={style.body}>
        <div className={style.left}>
          <VStack gap="4">
            <HStack gap="4" className={style.dates}>
              <time>{formatDatetime(publishedAt)}</time>
              <span>・</span>
              <span>{endsOn ? t('message.period', { datetime: formatNumericDate(endsOn) }) : t('message.noPeriod')}</span>
              {expiresAt && (
                <>
                  <span>・</span>
                  <span>{t('message.expiresAt', { datetime: formatDatetime(expiresAt) })}</span>
                </>
              )}
            </HStack>
            <HStack gap="4" className={style.counts}>
              <HStack gap="2">
                <IconCaret size="14" />
                <span>{viewCount.toLocaleString()}</span>
              </HStack>
              <HStack gap="2">
                <IconPerson size="14" type="base" />
                <span>{joined.toLocaleString()}</span>
              </HStack>
              <HStack gap="2">
                <IconChat size="14" />
                <span>{thread.toLocaleString()}</span>
              </HStack>
              <CountLike isLike={mediaUser.isLike} disable={!user.isActive} size="14" count={likeCount} onClick={onLike} />
            </HStack>
            <Hashtags hashtags={hashtags} mediaPath={MediaPath.Chat} mediaUlid={ulid} isOwner={isOwner} onUpdate={onHashtags} />
            <MediaRelation mediaPath={MediaPath.Chat} mediaUlid={ulid} isOwner={isOwner} />
          </VStack>
          <Divide />
          <HStack gap="4" justify="between">
            <ProfileInfo avatar={channel.avatar} ulid={channel.ownerUlid} name={channel.name} countLabel={t('count.subscribers')} count={subscriberCount} />
            <div className={style.subscribe}>
              <SubscribeButton
                isSubscribe={mediaUser.isSubscribe}
                disabled={isFollowDisable}
                count={subscriberCount}
                channel={channel}
                onSubscribe={onSubscribe}
              />
            </div>
          </HStack>
          <MediaDescription content={content} isExpand={isContentExpand} className={style.content_detail} onExpand={onContentExpand} />
        </div>
        <div className={style.right}>
          <Advertise userUlid={channel.ownerUlid} channelName={channel.name} isLarge />
          <MediaDetailSeries series={series} mediaPath={MediaPath.Chat} ulid={ulid} userUlid={channel.ownerUlid} channelUlid={channel.ulid} className={style.series} />
        </div>
      </div>
    </div>
  )
}
