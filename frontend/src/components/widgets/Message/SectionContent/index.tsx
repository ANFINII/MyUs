import { useTranslation } from 'react-i18next'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { ChatOut, ChatDetailOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import { useUser } from 'components/hooks/useUser'
import ButtonClose from 'components/parts/Button/Close'
import CountLike from 'components/parts/Count/Like'
import CountView from 'components/parts/Count/View'
import Divide from 'components/parts/Divide'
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
  detail: ChatDetailOut
  series: MediaSeriesOut<ChatOut>
  subscriberCount: number
  isContent: boolean
  isContentExpand: boolean
  isSubscribeDisabled: boolean
  isOwner: boolean
  onLike: () => void
  onSubscribe: (data: SubscribeOut) => void
  onHashtags: (hashtags: HashtagOut[]) => void
  onContentExpand: () => void
  onClose: () => void
}

export default function SectionContent(props: Props): React.JSX.Element {
  const { detail, series, subscriberCount, isContent, isContentExpand, isSubscribeDisabled, isOwner, onLike, onSubscribe, onHashtags, onContentExpand, onClose } = props
  const { ulid, title, content, endsOn, expiresAt, viewCount, likeCount, publishedAt, channel, mediaUser, hashtags } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { formatDatetime, formatNumericDate } = useDatetime()

  return (
    <div className={cx(style.content, isContent && style.active)}>
      <div className={style.header}>
        <h2 title={title} className={style.title}>
          {title}
        </h2>
        <ButtonClose size="l" onClick={onClose} />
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
              <CountView size="14" viewCount={viewCount} />
              <CountLike isLike={mediaUser.isLike} disable={!user.isActive} size="14" count={likeCount} onClick={onLike} />
            </HStack>
            <MediaRelation mediaPath={MediaPath.Chat} mediaUlid={ulid} isOwner={isOwner} />
            <Hashtags hashtags={hashtags} mediaPath={MediaPath.Chat} mediaUlid={ulid} isOwner={isOwner} onUpdate={onHashtags} />
          </VStack>
          <Divide />
          <HStack gap="4" justify="between">
            <ProfileInfo avatar={channel.avatar} ulid={channel.owner.ulid} name={channel.name} countLabel={t('count.subscribers')} count={subscriberCount} />
            <div className={style.subscribe}>
              <SubscribeButton isSubscribe={mediaUser.isSubscribe} disabled={isSubscribeDisabled} count={subscriberCount} channel={channel} onSubscribe={onSubscribe} />
            </div>
          </HStack>
          <MediaDescription content={content} isExpand={isContentExpand} className={style.content_detail} onExpand={onContentExpand} />
        </div>
        <div className={style.right}>
          <Advertise userUlid={channel.owner.ulid} channelName={channel.name} isLarge />
          <MediaDetailSeries series={series} mediaPath={MediaPath.Chat} ulid={ulid} userUlid={channel.owner.ulid} channelUlid={channel.ulid} className={style.series} />
        </div>
      </div>
    </div>
  )
}
