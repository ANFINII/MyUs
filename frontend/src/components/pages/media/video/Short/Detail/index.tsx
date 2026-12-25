import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postLikeMedia } from 'api/internal/media/interaction/like'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { VideoDetailOut } from 'api/schema/media'
import { FetchError, MediaType, VideoType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { videoPath } from 'utils/functions/media/video'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import CountLike from 'components/parts/Count/Like'
import IconChat from 'components/parts/Icon/Chat'
import IconCross from 'components/parts/Icon/Cross'
import ShareButton from 'components/widgets/Button/Share'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import CommentSection from 'components/widgets/Comment/Section'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'
import ProfileInfo from 'components/widgets/ProfileInfo'
import style from '../Short.module.scss'

interface Props {
  detail: VideoDetailOut
}

export default function ShortDetail(props: Props): React.JSX.Element {
  const { detail } = props
  const { ulid, title, content, channel, mediaUser } = detail

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const [isPanel, setIsPanel] = useState<boolean>(false)

  const [formState, setFormState] = useState<MediaDetailState>({
    isLike: mediaUser.isLike,
    isSubscribe: mediaUser.isSubscribe,
    likeCount: detail.likeCount,
    subscriberCount: channel.subscriberCount,
    comments: detail.comments,
    hashtags: detail.hashtags,
  })

  const { isLike, isSubscribe, likeCount, subscriberCount, comments } = formState

  const handlePanel = () => setIsPanel(!isPanel)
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
        <CountLike isLike={isLike} disable={!user.isActive} size="24" count={likeCount} onClick={handleLike} />
        <button type="button" title={t('comment.title')} className={cx(style.action, isPanel && style.active)} onClick={handlePanel}>
          <IconChat size="24" />
          <span>{comments.length}</span>
        </button>
        <ShareButton path={videoPath(ulid, VideoType.Normal)} title={title} name={channel.name} isUp />
      </div>
      {isPanel && (
        <div className={style.panel}>
          <div className={style.panel_head}>
            <h2>{title}</h2>
            <button type="button" title={t('action.close')} className={style.close} onClick={handlePanel}>
              <IconCross size="24" />
            </button>
          </div>
          <div className={style.channel}>
            <ProfileInfo avatar={channel.avatar} ulid={channel.owner.ulid} name={channel.name} countLabel={t('count.subscribers')} count={subscriberCount} />
            <SubscribeButton isSubscribe={isSubscribe} disabled={!user.isActive || user.ulid === channel.owner.ulid} count={subscriberCount} channel={channel} onSubscribe={handleSubscribe} />
          </div>
          <p className={style.content}>{content}</p>
          <CommentSection ulid={ulid} comments={comments} setFormState={setFormState} />
        </div>
      )}
    </>
  )
}
