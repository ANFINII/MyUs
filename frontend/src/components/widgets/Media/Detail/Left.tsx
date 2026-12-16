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
import { CommentSort, FetchError, MediaPath } from 'utils/constants/enum'
import { mediaTypeMap } from 'utils/constants/map'
import { pathMediaName } from 'utils/functions/common'
import { commentTypeNameEnum, sortComments } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import Select from 'components/parts/Input/Select'
import CommentContent from 'components/widgets/Comment/Content'
import CommentInput from 'components/widgets/Comment/Input'
import MediaInfo from 'components/widgets/Media/Info'
import style from './Common.module.scss'

const COMMENT_PAGE_SIZE = 20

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
    createdAt: Date
    comments: CommentOut[]
    hashtags: HashtagOut[]
    channel: ChannelOut
    mediaUser: MediaUserOut
    mediaPath: MediaPath
  }
}

export default function MediaDetailLeft(props: Props): React.JSX.Element {
  const { media } = props
  const { title, content, viewCount, publishedAt, createdAt, channel, mediaUser } = media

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
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isContentView, setIsContentView] = useState<boolean>(false)
  const [commentLimit, setCommentLimit] = useState<number>(COMMENT_PAGE_SIZE)
  const [commentSort, setCommentSort] = useState<CommentSort>(CommentSort.Latest)
  const [formState, setFormState] = useState<MediaDetailState>(initFormState)

  const { isLike, isSubscribe, likeCount, subscriberCount, text, comments, hashtags } = formState
  const isOwner = user.isActive && user.ulid === channel.owner.ulid
  const commentRest = comments.length - commentLimit
  const isSubscribeDisabled = !user.isActive || user.ulid === channel.owner.ulid
  const sortOptions = Object.values(CommentSort).map((value) => ({ label: t(`commentSort.${value}`), value }))

  const handleContentView = () => setIsContentView(!isContentView)
  const handleCommentMore = () => setCommentLimit(commentLimit + COMMENT_PAGE_SIZE)
  const handleCommentClose = () => setCommentLimit(COMMENT_PAGE_SIZE)
  const handleCommentSort = (e: ChangeEvent<HTMLSelectElement>) => {
    setCommentSort(e.target.value as CommentSort)
    setCommentLimit(COMMENT_PAGE_SIZE)
  }
  const handleHashtags = (hashtags: HashtagOut[]) => setFormState((prev) => ({ ...prev, hashtags }))
  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setFormState((prev) => ({ ...prev, text: e.target.value }))
  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))

  const handleLike = async () => {
    const ulid = String(router.query.ulid ?? '')
    const request: LikeMediaIn = { ulid, mediaType: mediaTypeMap[media.mediaPath] }
    const ret = await postLikeMedia(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, ...data }))
  }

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
        <MediaInfo
          mediaPath={media.mediaPath}
          ulid={media.ulid}
          size="l"
          title={title}
          publishedAt={publishedAt}
          createdAt={createdAt}
          viewCount={viewCount}
          likeCount={likeCount}
          isLike={isLike}
          hashtags={hashtags}
          channel={channel}
          subscriberCount={subscriberCount}
          isSubscribe={isSubscribe}
          isSubscribeDisabled={isSubscribeDisabled}
          isOwner={isOwner}
          content={content}
          isContentExpand={isContentView}
          onLike={handleLike}
          onSubscribe={handleSubscribe}
          onHashtags={handleHashtags}
          onContentExpand={handleContentView}
        />
      </section>

      <section className={style.comment}>
        <div className={style.head}>
          <h3>
            {t('comment.title')}
            <span>{t('comment.count', { count: comments.length })}</span>
          </h3>
          <Select value={commentSort} aria-label={t('comment.sort')} options={sortOptions} className={style.sort} onChange={handleCommentSort} />
        </div>
        <CommentInput value={text} loading={loading} onChange={handleComment} onClick={handleMediaComment} />
        {sortComments(comments, commentSort)
          .slice(0, commentLimit)
          .map((comment) => (
            <CommentContent key={comment.ulid} comment={comment} setFormState={setFormState} />
          ))}
        {comments.length > COMMENT_PAGE_SIZE && (
          <div className={style.comment_more}>
            {commentRest > 0 ? (
              <Button className="w_full" name={t('comment.more')} onClick={handleCommentMore} />
            ) : (
              <Button className="w_full" name={t('action.close')} onClick={handleCommentClose} />
            )}
          </div>
        )}
      </section>
    </div>
  )
}
