import { useTranslation } from 'react-i18next'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { ChatOut, ChatDetailOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import ButtonClose from 'components/parts/Button/Close'
import HStack from 'components/parts/Stack/Horizontal'
import Advertise from 'components/widgets/Advertise'
import MediaInfo from 'components/widgets/Media/Info'
import MediaDetailSeries from 'components/widgets/Media/Series'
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
          <MediaInfo
            mediaPath={MediaPath.Chat}
            ulid={ulid}
            size="s"
            viewCount={viewCount}
            likeCount={likeCount}
            isLike={mediaUser.isLike}
            hashtags={hashtags}
            channel={channel}
            subscriberCount={subscriberCount}
            isSubscribe={mediaUser.isSubscribe}
            isSubscribeDisabled={isSubscribeDisabled}
            isOwner={isOwner}
            content={content}
            isContentExpand={isContentExpand}
            onLike={onLike}
            onSubscribe={onSubscribe}
            onHashtags={onHashtags}
            onContentExpand={onContentExpand}
          >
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
          </MediaInfo>
        </div>
        <div className={style.right}>
          <Advertise userUlid={channel.owner.ulid} channelName={channel.name} isLarge />
          <MediaDetailSeries series={series} mediaPath={MediaPath.Chat} ulid={ulid} userUlid={channel.owner.ulid} channelUlid={channel.ulid} className={style.series} />
        </div>
      </div>
    </div>
  )
}
