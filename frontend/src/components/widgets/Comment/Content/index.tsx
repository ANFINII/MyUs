import { useState, SetStateAction, ChangeEvent, Dispatch } from 'react'
import { useTranslation } from 'react-i18next'
import { Reply, Comment, CommnetIn } from 'types/internal/comment'
import { LikeCommentIn } from 'types/internal/user'
import { postComment, putComment, deleteComment } from 'api/internal/comment'
import { postLikeComment } from 'api/internal/user'
import { FetchError } from 'utils/constants/enum'
import { pathMediaName } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { commentTypeNameEnum } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import IconEdit from 'components/parts/Icon/Edit'
import IconTrash from 'components/parts/Icon/Trash'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'
import CommentDeleteModal from 'components/widgets/Modal/CommentDelete'
import View from 'components/widgets/View'
import CommentForm from '../Form'
import CommentInfo from '../Info'
import CommentThread from '../Thread'

interface Props {
  comment: Comment
  setFormState: Dispatch<SetStateAction<MediaDetailState>>
}

export default function CommentContent(props: Props): React.JSX.Element {
  const { comment, setFormState } = props
  const { ulid, author, text } = comment

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isReplyView, setIsReplyView] = useState<boolean>(false)
  const [isThreadView, setIsThreadView] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(comment.isCommentLike)
  const [likeCount, setLikeCount] = useState<number>(comment.likeCount)
  const [commentText, setCommentText] = useState<string>('')
  const [replyText, setReplyText] = useState<string>('')
  const [replys, setReplys] = useState<Reply[]>(comment.replys)

  const disabled = author.ulid !== user.ulid
  const handleMenu = () => setIsMenu(!isMenu)
  const handleModal = () => setIsModal(!isModal)
  const handleEditToggle = () => setIsEdit(!isEdit)
  const handleReplyView = () => setIsReplyView(!isReplyView)
  const handleThreadView = () => setIsThreadView(!isThreadView)
  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setCommentText(e.target.value)
  const handleReply = (e: ChangeEvent<HTMLTextAreaElement>) => setReplyText(e.target.value)

  const handleLike = async () => {
    const request: LikeCommentIn = { ulid }
    const ret = await postLikeComment(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setIsLike(data.isLike)
    setLikeCount(data.likeCount)
  }

  const handleEdit = () => {
    setCommentText(text)
    handleEditToggle()
  }

  const handleMediaReply = async () => {
    handleLoading(true)
    const text = replyText
    const typeName = commentTypeNameEnum(pathMediaName(router.pathname))
    const objectUlid = String(router.query.ulid ?? '')
    const parentUlid = ulid
    const request: CommnetIn = { text, typeName, objectUlid, parentUlid }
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

  const handleUpdate = async () => {
    handleLoading(true)
    const text = commentText
    const ret = await putComment(ulid, { text })
    if (ret.isErr()) {
      handleToast(FetchError.Put, true)
      handleLoading(false)
      return
    }
    setFormState((prev) => ({ ...prev, comments: prev.comments.map((c) => (c.ulid === ulid ? { ...c, text } : c)) }))
    handleLoading(false)
    handleEditToggle()
  }

  const handleDelete = async () => {
    handleLoading(true)
    const ret = await deleteComment(ulid)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Delete, true)
      return
    }
    handleLoading(false)
    setFormState((prev) => ({ ...prev, comments: prev.comments.filter((c) => c.ulid !== comment.ulid) }))
    handleModal()
  }

  const handleReplyCancel = () => {
    setReplyText('')
    handleReplyView()
  }

  const actionItems = [
    { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEdit },
    { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true },
  ]

  return (
    <div>
      <HStack align="start">
        <HStack gap="4" align="start" className="w_full">
          <AvatarLink src={author.avatar} ulid={author.ulid} title={author.nickname} />
          <VStack gap="4" className="w_full">
            {!isEdit ? <CommentInfo comment={comment} /> : <CommentForm value={commentText} name={t('action.update')} color="green" loading={loading} onChange={handleComment} onSubmit={handleUpdate} onCancel={handleEditToggle} />}
            <HStack gap="4" className="fs_12">
              <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
              <View isView={isReplyView} onView={handleReplyView} size="s" color="grey" content={t('action.reply')} />
              <View isView={isThreadView} onView={handleThreadView} size="s" color="grey" content={t('comment.thread', { count: replys.length })} />
            </HStack>
            {isReplyView && (
              <HStack gap="4" align="start">
                <AvatarLink size="s" src={user.avatar} ulid={user.ulid} title={user.nickname} className="m_2" />
                <CommentForm value={replyText} name={t('action.reply')} color="blue" loading={loading} onChange={handleReply} onSubmit={handleMediaReply} onCancel={handleReplyCancel} />
              </HStack>
            )}
          </VStack>
        </HStack>
        <ActionButton open={isMenu} onMenu={handleMenu} size="s" isRound disabled={disabled} actionItems={actionItems} />
        <CommentDeleteModal open={isModal} onClose={handleModal} loading={loading} onAction={handleDelete} comment={comment} />
      </HStack>

      {isThreadView && (
        <VStack gap="5" className={cx(replys.length > 0 && 'mt_10 ml_50')}>
          {replys.map((reply) => (
            <CommentThread key={reply.ulid} reply={reply} setReplys={setReplys} />
          ))}
        </VStack>
      )}
    </div>
  )
}
