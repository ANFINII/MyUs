import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postLikeMedia } from 'api/internal/media/interaction/like'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { VideoDetailOut } from 'api/schema/media'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { FetchError, MediaPath, MediaType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatCount } from 'utils/functions/media/common'
import { videoPath } from 'utils/functions/media/video'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Avatar from 'components/parts/Avatar'
import ButtonCircle from 'components/parts/Button/Circle'
import ButtonClose from 'components/parts/Button/Close'
import IconChat from 'components/parts/Icon/Chat'
import IconHeart from 'components/parts/Icon/Heart'
import ShareButton from 'components/widgets/Button/Share'
import CommentSection from 'components/widgets/Comment/Section'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'
import MediaInfo from 'components/widgets/Media/Info'
import style from '../Short.module.scss'

type Panel = 'info' | 'comment' | ''

interface Props {
  detail: VideoDetailOut
  isOpen: boolean
  onOpen: (ulid: string) => void
}

export default function ShortDetail(props: Props): React.JSX.Element {
  const { detail, isOpen, onOpen } = props
  const { ulid, title, content, viewCount, isLimited, publishedAt, createdAt, category, channel, mediaUser } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const [panel, setPanel] = useState<Panel>('')
  const [isContentView, setIsContentView] = useState<boolean>(false)

  const [formState, setFormState] = useState<MediaDetailState>({
    isLike: mediaUser.isLike,
    isSubscribe: mediaUser.isSubscribe,
    likeCount: detail.likeCount,
    subscriberCount: channel.subscriberCount,
    comments: detail.comments,
    hashtags: detail.hashtags,
  })

  const { isLike, isSubscribe, likeCount, subscriberCount, comments, hashtags } = formState
  const isOwner = user.isActive && user.ulid === channel.owner.ulid

  const isInfo = isOpen && panel === 'info'
  const isComment = isOpen && panel === 'comment'

  const handleClose = () => onOpen('')

  const handleInfo = () => {
    if (isInfo) return handleClose()
    setPanel('info')
    setIsContentView(false)
    onOpen(ulid)
  }

  const handleComment = () => {
    if (isComment) return handleClose()
    setPanel('comment')
    onOpen(ulid)
  }

  const handleContentView = () => setIsContentView(!isContentView)
  const handleHashtags = (hashtags: HashtagOut[]) => setFormState((prev) => ({ ...prev, hashtags }))
  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))

  const handleLike = async () => {
    const ret = await postLikeMedia({ ulid, mediaType: MediaType.Video })
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, ...data }))
  }

  return (
    <>
      <div className={style.actions}>
        <div className={style.action}>
          <ButtonCircle title={t('manage.form.content')} icon={<Avatar src={channel.avatar} size="100%" color="grey" />} isPressed={isInfo} className={cx(style.round, style.avatar)} onClick={handleInfo} />
          <span>{t('manage.form.content')}</span>
        </div>
        <div className={style.action}>
          <ButtonCircle title={t('comment.title')} icon={<IconChat size="22" />} background="gray" isPressed={isComment} className={cx(style.round, style.chat)} onClick={handleComment} />
          <span>{formatCount(comments.length)}</span>
        </div>
        <div className={cx(style.action, isLike && style.like)}>
          <ButtonCircle title={t('manage.table.like')} icon={<IconHeart size="22" type={isLike ? 'on' : 'off'} weight="bold" />} background="gray" isPressed={isLike} disabled={!user.isActive} className={cx(style.round, style.heart)} onClick={handleLike} />
          <span>{formatCount(likeCount)}</span>
        </div>
        <div className={style.action}>
          <ShareButton path={videoPath(ulid)} title={title} name={channel.name} isUp isCircle className={cx(style.round, style.share)} />
          <span>{t('share.button')}</span>
        </div>
      </div>
      <div className={cx(style.slot, isOpen && style.open)}>
        {panel === 'info' && (
          <div className={style.panel}>
            <ButtonClose title={t('action.close')} size="l" className={style.close} onClick={handleClose} />
            <div className={style.info}>
              <MediaInfo
                mediaPath={MediaPath.Video}
                ulid={ulid}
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
                isSubscribeDisabled={!user.isActive || user.ulid === channel.owner.ulid}
                isOwner={isOwner}
                content={content}
                category={category}
                isContentExpand={isContentView}
                isReaction={false}
                isFill
                onLike={handleLike}
                onSubscribe={handleSubscribe}
                onHashtags={handleHashtags}
                onContentExpand={handleContentView}
              />
            </div>
          </div>
        )}
        {panel === 'comment' && (
          <div className={cx(style.panel, style.comment_panel)}>
            <CommentSection ulid={ulid} comments={comments} className={style.comment_section} setFormState={setFormState} onClose={handleClose} />
          </div>
        )}
      </div>
    </>
  )
}
