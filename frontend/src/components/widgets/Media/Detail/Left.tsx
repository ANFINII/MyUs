import { useState } from 'react'
import { postLikeMedia } from 'api/internal/media/interaction/like'
import { ChannelOut } from 'api/schema/channel'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { LikeMediaIn } from 'api/schema/media/interaction/like'
import { CategoryOut } from 'api/schema/media/metadata/category'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaUserOut } from 'api/schema/user'
import { FetchError, MediaPath } from 'utils/constants/enum'
import { mediaTypeMap } from 'utils/constants/map'
import { useLiveComments } from 'components/hooks/useLiveComments'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import MediaAsideButton from 'components/widgets/Button/MediaAside'
import CommentSection from 'components/widgets/Comment/Section'
import MediaInfo from 'components/widgets/Media/Info'
import style from './Common.module.scss'

export interface MediaDetailState {
  isLike: boolean
  isSubscribe: boolean
  likeCount: number
  subscriberCount: number
  comments: CommentOut[]
  hashtags: HashtagOut[]
}

interface Props {
  isTheater: boolean
  liveUlid?: string
  media: {
    ulid: string
    title: string
    content: string
    viewCount: number
    likeCount: number
    isLimited: boolean
    publishedAt: Date
    createdAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    category: CategoryOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
}

export default function MediaDetailLeft(props: Props): React.JSX.Element {
  const { isTheater, liveUlid, media } = props
  const { title, content, viewCount, isLimited, publishedAt, createdAt, channel, category, mediaUser } = media

  const initFormState = {
    isLike: mediaUser.isLike,
    isSubscribe: mediaUser.isSubscribe,
    likeCount: media.likeCount,
    subscriberCount: channel.subscriberCount,
    comments: media.comments,
    hashtags: media.hashtags,
  }

  const router = useRouter()
  const { user } = useUser()
  const { handleToast } = useToast()
  const [isContentView, setIsContentView] = useState<boolean>(false)
  const [formState, setFormState] = useState<MediaDetailState>(initFormState)

  useLiveComments(liveUlid, setFormState)

  const { isLike, isSubscribe, likeCount, subscriberCount, comments, hashtags } = formState
  const isOwner = user.isActive && user.ulid === channel.owner.ulid
  const isSubscribeDisabled = !user.isActive || user.ulid === channel.owner.ulid

  const handleContentView = () => setIsContentView(!isContentView)
  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))
  const handleHashtags = (hashtags: HashtagOut[]) => setFormState((prev) => ({ ...prev, hashtags }))

  const handleLike = async () => {
    const ulid = String(router.query.ulid ?? '')
    const request: LikeMediaIn = { ulid, mediaType: mediaTypeMap[media.mediaPath] }
    const ret = await postLikeMedia(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, ...data }))
  }

  return (
    <div className={style.media_detail_left}>
      <section className={style.head}>
        <MediaInfo
          mediaPath={media.mediaPath}
          ulid={media.ulid}
          title={title}
          isLimited={isLimited}
          publishedAt={publishedAt}
          createdAt={createdAt}
          viewCount={viewCount}
          likeCount={likeCount}
          isLike={isLike}
          isLikeDisabled={!user.isActive}
          hashtags={hashtags}
          channel={channel}
          subscriberCount={subscriberCount}
          isSubscribe={isSubscribe}
          isSubscribeDisabled={isSubscribeDisabled}
          isOwner={isOwner}
          content={content}
          category={category}
          isContentExpand={isContentView}
          button={!isTheater && <MediaAsideButton />}
          onLike={handleLike}
          onSubscribe={handleSubscribe}
          onHashtags={handleHashtags}
          onContentExpand={handleContentView}
        />
      </section>

      <CommentSection ulid={media.ulid} comments={comments} className={style.comment} setFormState={setFormState} />
    </div>
  )
}
