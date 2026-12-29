import { useTranslation } from 'react-i18next'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { ChatOut, ChatDetailOut } from 'api/schema/media'
import { MediaSeriesOut } from 'api/schema/media/common'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import ButtonClose from 'components/parts/Button/Close'
import MediaAside from 'components/widgets/Media/Aside'
import MediaInfo from 'components/widgets/Media/Info'
import style from './SectionContent.module.scss'

interface Props {
  detail: ChatDetailOut
  series: MediaSeriesOut<ChatOut>
  subscriberCount: number
  isContent: boolean
  isContentExpand: boolean
  isSlide: boolean
  isLikeDisabled: boolean
  isSubscribeDisabled: boolean
  isOwner: boolean
  onLike: () => void
  onSubscribe: (data: SubscribeOut) => void
  onHashtags: (hashtags: HashtagOut[]) => void
  onContentExpand: () => void
  onClose: () => void
}

export default function SectionContent(props: Props): React.JSX.Element {
  const { detail, series, subscriberCount, isContent, isContentExpand, isSlide, isLikeDisabled, isSubscribeDisabled, isOwner, onLike, onSubscribe, onHashtags, onContentExpand, onClose } = props
  const { ulid, title, content, viewCount, likeCount, isLimited, publishedAt, createdAt, channel, category, mediaUser, hashtags } = detail

  const { t } = useTranslation()

  return (
    <div className={cx(style.content, isContent && style.active, isSlide && style.slide)}>
      <div className={style.header}>
        <h2 className={style.title}>{t('message.detail')}</h2>
        <ButtonClose size="l" onClick={onClose} />
      </div>
      <div className={style.body} data-chat-scroll>
        <div className={style.left}>
          <MediaInfo
            mediaPath={MediaPath.Chat}
            ulid={ulid}
            title={title}
            isLimited={isLimited}
            publishedAt={publishedAt}
            createdAt={createdAt}
            viewCount={viewCount}
            likeCount={likeCount}
            isLike={mediaUser.isLike}
            isLikeDisabled={isLikeDisabled}
            hashtags={hashtags}
            channel={channel}
            subscriberCount={subscriberCount}
            isSubscribe={mediaUser.isSubscribe}
            isSubscribeDisabled={isSubscribeDisabled}
            isOwner={isOwner}
            content={content}
            category={category}
            isContentExpand={isContentExpand}
            onLike={onLike}
            onSubscribe={onSubscribe}
            onHashtags={onHashtags}
            onContentExpand={onContentExpand}
          />
        </div>
        <div className={style.right}>
          <MediaAside mediaPath={MediaPath.Chat} ulid={ulid} userUlid={channel.owner.ulid} channelUlid={channel.ulid} series={series} seriesClassName={style.series} />
        </div>
      </div>
    </div>
  )
}
