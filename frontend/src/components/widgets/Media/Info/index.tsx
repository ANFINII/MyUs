import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaPath } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { categoryName } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import CountLike from 'components/parts/Count/Like'
import CountView from 'components/parts/Count/View'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import ShareButton from 'components/widgets/Button/Share'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import MediaChildren from 'components/widgets/Media/Children'
import MediaDescription from 'components/widgets/Media/Description'
import Hashtags from 'components/widgets/Media/Hashtags'
import MediaRelation from 'components/widgets/Media/Relation'
import MembershipButton from 'components/widgets/MembershipButton'
import ProfileInfo from 'components/widgets/ProfileInfo'
import style from './Info.module.scss'

interface Props {
  mediaPath: MediaPath
  ulid: string
  title: string
  isLimited: boolean
  publishedAt: Date
  createdAt: Date
  viewCount: number
  likeCount: number
  isLike: boolean
  isLikeDisabled: boolean
  hashtags: HashtagOut[]
  channel: ChannelOut
  subscriberCount: number
  isSubscribe: boolean
  isSubscribeDisabled: boolean
  isOwner: boolean
  content: string
  category: CategoryOut
  isContentExpand: boolean
  isReaction?: boolean
  isFill?: boolean
  button?: React.ReactNode
  onLike: () => void
  onSubscribe: (data: SubscribeOut) => void
  onHashtags: (hashtags: HashtagOut[]) => void
  onContentExpand: () => void
}

export default function MediaInfo(props: Props): React.JSX.Element {
  const {
    mediaPath,
    ulid,
    title,
    isLimited,
    publishedAt,
    createdAt,
    viewCount,
    likeCount,
    isLike,
    isLikeDisabled,
    hashtags,
    channel,
    subscriberCount,
    isSubscribe,
    isSubscribeDisabled,
    isOwner,
    content,
    category,
    isContentExpand,
    isReaction = true,
    isFill = false,
    button,
    onLike,
    onSubscribe,
    onHashtags,
    onContentExpand,
  } = props

  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()

  const metas = [
    { label: t('manage.form.category'), value: categoryName(category, i18n.language) },
    { label: t('mediaDetail.audience'), value: isLimited ? t('membership.limited') : t('mediaDetail.everyone') },
    { label: t('manage.form.publishedAt'), value: formatDatetime(publishedAt) },
  ]

  const heading = (
    <h1 title={title} className={style.title}>
      {title}
    </h1>
  )

  const summary = (
    <>
      <div className={style.counts}>
        <CountView size="16" viewCount={viewCount} />
        {isReaction && <CountLike isLike={isLike} disable={isLikeDisabled} size="16" count={likeCount} onClick={onLike} />}
        <div className={style.share}>
          <MembershipButton channel={channel} isSelf={isOwner} />
          {isReaction && <ShareButton path={`/media/${mediaPath}/${ulid}`} title={title} name={channel.name} isTime={mediaPath === MediaPath.Video || mediaPath === MediaPath.Audio} />}
          {button}
        </div>
      </div>
      <HStack justify="between" gap="4" className={style.profile}>
        <ProfileInfo avatar={channel.avatar} ulid={channel.owner.ulid} name={channel.name} countLabel={t('count.subscribers')} count={subscriberCount} />
        <div className={style.subscribe}>
          <SubscribeButton isSubscribe={isSubscribe} disabled={isSubscribeDisabled} count={subscriberCount} channel={channel} onSubscribe={onSubscribe} />
        </div>
      </HStack>
    </>
  )

  const relations = (
    <>
      <div className={style.meta}>
        <MediaRelation mediaPath={mediaPath} mediaUlid={ulid} createdAt={createdAt} isOwner={isOwner} />
        <Hashtags hashtags={hashtags} mediaPath={mediaPath} mediaUlid={ulid} isOwner={isOwner} onUpdate={onHashtags} />
      </div>
      <MediaChildren mediaPath={mediaPath} mediaUlid={ulid} />
    </>
  )

  return (
    <VStack gap="8" className={cx(!isReaction && style.compact, isFill && style.fill, isFill && isContentExpand && style.expanded)}>
      {isFill ? (
        <>
          {heading}
          <div className={style.top}>
            <VStack gap="8" className={style.clip}>
              {summary}
              {relations}
            </VStack>
          </div>
        </>
      ) : (
        <>
          <VStack gap="4">
            {heading}
            {summary}
          </VStack>
          {relations}
        </>
      )}
      <MediaDescription content={content} metas={metas} isExpand={isContentExpand} isFill={isFill} onExpand={onContentExpand} />
    </VStack>
  )
}
