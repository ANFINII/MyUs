import { useState, SetStateAction, ChangeEvent, Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postComment, postCommentPin } from 'api/internal/media/interaction/comment'
import { ReplyOut, CommentOut, CommentCreateIn } from 'api/schema/media/interaction/comment'
import { FetchError } from 'utils/constants/enum'
import { pathMediaName } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { toDate } from 'utils/functions/datetime'
import { commentTypeNameEnum } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import IconPin from 'components/parts/Icon/Pin'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'
import View from 'components/widgets/View'
import style from './Content.module.scss'
import CommentForm from '../Form'
import CommentItem from '../Item'

interface Props {
  objectUlid: string
  comment: CommentOut
  isOwner: boolean
  setFormState: Dispatch<SetStateAction<MediaDetailState>>
}

export default function CommentContent(props: Props): React.JSX.Element {
  const { objectUlid, comment, isOwner, setFormState } = props
  const { ulid, pinnedAt } = comment

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isReplyView, setIsReplyView] = useState<boolean>(false)
  const [isThreadView, setIsThreadView] = useState<boolean>(false)
  const [replyText, setReplyText] = useState<string>('')
  const [replys, setReplys] = useState<ReplyOut[]>(comment.replys)

  const handleThreadView = () => setIsThreadView(!isThreadView)
  const handleReplyView = () => setIsReplyView(!isReplyView)
  const handleReply = (e: ChangeEvent<HTMLTextAreaElement>) => setReplyText(e.target.value)

  const handleMediaReply = async () => {
    handleLoading(true)
    const text = replyText
    const typeName = commentTypeNameEnum(pathMediaName(router.pathname))
    const parentUlid = ulid
    const request: CommentCreateIn = { typeName, objectUlid, parentUlid, text }
    const ret = await postComment(request)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Post, true)
      return
    }
    setReplys([ret.value, ...replys])
    handleLoading(false)
    setReplyText('')
  }

  const handleReplyCancel = () => {
    setReplyText('')
    handleReplyView()
  }

  const handlePin = async () => {
    const ret = await postCommentPin(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const pinnedAt = ret.value.isPinned ? toDate() : undefined
    setFormState((prev) => ({ ...prev, comments: prev.comments.map((c) => ({ ...c, pinnedAt: c.ulid === ulid ? pinnedAt : undefined })) }))
  }

  const handleUpdate = (ulid: string, text: string) => {
    setFormState((prev) => ({ ...prev, comments: prev.comments.map((c) => (c.ulid === ulid ? { ...c, text } : c)) }))
  }

  const handleDelete = (ulid: string) => {
    setFormState((prev) => ({ ...prev, comments: prev.comments.filter((c) => c.ulid !== ulid) }))
  }

  const handleReplyUpdate = (ulid: string, text: string) => {
    setReplys((prev) => prev.map((c) => (c.ulid === ulid ? { ...c, text } : c)))
  }

  const handleReplyDelete = (ulid: string) => {
    setReplys((prev) => prev.filter((c) => c.ulid !== ulid))
  }

  const actions = (
    <>
      <View isView={isReplyView} onView={handleReplyView} size="s" color="grey" content={t('action.reply')} />
      {replys.length > 0 && <View isView={isThreadView} onView={handleThreadView} size="s" color="grey" content={t('comment.replys', { count: replys.length })} />}
    </>
  )

  return (
    <div className={style.content}>
      {pinnedAt && (
        <div className={style.pinned}>
          <IconPin size="14" />
          <span>{t('comment.pinned')}</span>
        </div>
      )}
      <CommentItem comment={comment} isPinned={!!pinnedAt} actions={actions} onPin={isOwner ? handlePin : undefined} onUpdate={handleUpdate} onDelete={handleDelete}>
        {isReplyView && (
          <HStack align="start" gap="4">
            <AvatarLink size="s" src={user.avatar} ulid={user.ulid} title={user.nickname} className="m_2" />
            {user.isActive ? (
              <CommentForm value={replyText} name={t('action.reply')} color="blue" loading={loading} onChange={handleReply} onSubmit={handleMediaReply} onCancel={handleReplyCancel} />
            ) : (
              <TextareaLine name="text" placeholder={t('comment.loginRequired')} disabled />
            )}
          </HStack>
        )}
      </CommentItem>

      {isThreadView && (
        <VStack gap="4" className={cx(replys.length > 0 && 'mt_8 ml_50')}>
          {replys.map((reply) => (
            <CommentItem key={reply.ulid} comment={reply} size="s" onUpdate={handleReplyUpdate} onDelete={handleReplyDelete} />
          ))}
        </VStack>
      )}
    </div>
  )
}
