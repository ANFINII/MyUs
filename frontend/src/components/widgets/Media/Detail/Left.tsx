import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postComment } from 'api/internal/media/interaction/comment'
import { postLikeMedia } from 'api/internal/media/interaction/like'
import { ChannelOut } from 'api/schema/channel'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { CommentOut, CommentCreateIn } from 'api/schema/media/interaction/comment'
import { LikeMediaIn } from 'api/schema/media/interaction/like'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { MediaUserOut } from 'api/schema/user'
import { FetchError, MediaPath } from 'utils/constants/enum'
import { mediaTypeMap } from 'utils/constants/map'
import { pathMediaName } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { commentTypeNameEnum } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import CountLike from 'components/parts/Count/Like'
import CountView from 'components/parts/Count/View'
import Divide from 'components/parts/Divide'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import CommentContent from 'components/widgets/Comment/Content'
import CommentInput from 'components/widgets/Comment/Input'
import MediaDescription from 'components/widgets/Media/Description'
import Hashtags from 'components/widgets/Media/Hashtags'
import MediaRelation from 'components/widgets/Media/Relation'
import ProfileInfo from 'components/widgets/ProfileInfo'
import View from 'components/widgets/View'
import style from './Common.module.scss'

export interface MediaDetailState {
  isLike: boolean
  isSubscribe: boolean
  likeCount: number
  subscriberCount: number
  text: string
  comments: CommentOut[]
  hashtags: HashtagOut[]
}

interface Props {
  media: {
    ulid: string
    title: string
    content: string
    viewCount: number
    likeCount: number
    publishedAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
}

export default function MediaDetailLeft(props: Props): React.JSX.Element {
  const { media } = props
  const { title, content, viewCount, publishedAt, channel, mediaUser } = media

  const initFormState = {
    isLike: mediaUser.isLike,
    isSubscribe: mediaUser.isSubscribe,
    likeCount: media.likeCount,
    subscriberCount: channel.subscriberCount,
    text: '',
    comments: media.comments,
    hashtags: media.hashtags,
  }

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isContentView, setIsContentView] = useState<boolean>(false)
  const [isCommentView, setIsCommentView] = useState<boolean>(false)
  const [formState, setFormState] = useState<MediaDetailState>(initFormState)

  const { isLike, isSubscribe, likeCount, subscriberCount, text, comments, hashtags } = formState
  const isOwner = user.isActive && user.ulid === channel.owner.ulid
  const isSubscribeDisabled = !user.isActive || user.ulid === channel.owner.ulid
  const handleContentView = () => setIsContentView(!isContentView)
  const handleCommentView = () => setIsCommentView(!isCommentView)
  const handleHashtags = (hashtags: HashtagOut[]) => setFormState((prev) => ({ ...prev, hashtags }))
  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setFormState((prev) => ({ ...prev, text: e.target.value }))

  const handleLike = async () => {
    const ulid = String(router.query.ulid ?? '')
    const request: LikeMediaIn = { ulid, mediaType: mediaTypeMap[media.mediaPath] }
    const ret = await postLikeMedia(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, ...data }))
  }

  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))

  const handleMediaComment = async () => {
    handleLoading(true)
    const typeName = commentTypeNameEnum(pathMediaName(router.pathname))
    const objectUlid = String(router.query.ulid ?? '')
    const request: CommentCreateIn = { typeName, objectUlid, parentUlid: '', text }
    const ret = await postComment(request)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Post, true)
      return
    }
    const data = ret.value
    setFormState((prev) => ({ ...prev, text: '', comments: [data, ...prev.comments] }))
    handleLoading(false)
  }

  return (
    <div className={style.media_detail_left}>
      <section className={style.head}>
        <VStack gap="4">
          <h1 title={title}>{title}</h1>

          <time className={style.media_detail_aria_1}>{formatDatetime(publishedAt)}</time>

          <div className={style.media_detail_aria_2}>
            <CountView viewCount={viewCount} />
            <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
          </div>

          <Hashtags hashtags={hashtags} mediaPath={media.mediaPath} mediaUlid={media.ulid} isOwner={isOwner} onUpdate={handleHashtags} />
          <MediaRelation mediaPath={media.mediaPath} mediaUlid={media.ulid} isOwner={isOwner} />
        </VStack>

        <Divide />

        <div>
          <HStack gap="4" justify="between">
            <ProfileInfo avatar={channel.avatar} ulid={channel.owner.ulid} name={channel.name} countLabel={t('count.subscribers')} count={subscriberCount} />
            <div className={style.content_detail_p2}>
              <SubscribeButton isSubscribe={isSubscribe} disabled={isSubscribeDisabled} count={subscriberCount} channel={channel} onSubscribe={handleSubscribe} />
            </div>
          </HStack>
          <MediaDescription content={content} isExpand={isContentView} className={style.content_detail_p1} onExpand={handleContentView} />
        </div>
      </section>

      <section className={style.comment}>
        <Divide className={style.comment_divide} />
        <CommentInput count={comments.length} loading={loading} value={text} onChange={handleComment} onClick={handleMediaComment} />
        <View isView={isCommentView} onView={handleCommentView} gap="6" content={isCommentView ? t('action.collapse') : t('action.expand')}>
          <VStack gap="10" className={cx(style.comment_aria, isCommentView && style.active)}>
            {comments.map((comment) => (
              <CommentContent key={comment.ulid} comment={comment} setFormState={setFormState} />
            ))}
          </VStack>
        </View>
      </section>
    </div>
  )
}
