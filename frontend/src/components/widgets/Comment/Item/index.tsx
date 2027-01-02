import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { putComment, deleteComment } from 'api/internal/media/interaction/comment'
import { postLikeComment } from 'api/internal/media/interaction/like'
import { CommentOut, ReplyOut } from 'api/schema/media/interaction/comment'
import { LikeCommentIn } from 'api/schema/media/interaction/like'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import IconEdit from 'components/parts/Icon/Edit'
import IconPin from 'components/parts/Icon/Pin'
import IconTrash from 'components/parts/Icon/Trash'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import DeleteModal from 'components/widgets/Modal/Delete'
import CommentForm from '../Form'
import CommentInfo from '../Info'

interface Props {
  comment: CommentOut | ReplyOut
  size?: 's' | 'm'
  isPinned?: boolean
  actions?: React.ReactNode
  children?: React.ReactNode
  onPin?: () => void
  onUpdate: (ulid: string, text: string) => void
  onDelete: (ulid: string) => void
}

export default function CommentItem(props: Props): React.JSX.Element {
  const { comment, size = 'm', isPinned, actions, children, onPin, onUpdate, onDelete } = props
  const { ulid, author, text } = comment

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(comment.isCommentLike)
  const [likeCount, setLikeCount] = useState<number>(comment.likeCount)
  const [commentText, setCommentText] = useState<string>('')

  const isAuthor = author.ulid === user.ulid
  const handleMenu = () => setIsMenu(!isMenu)
  const handleModal = () => setIsModal(!isModal)
  const handleEditToggle = () => setIsEdit(!isEdit)
  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setCommentText(e.target.value)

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

  const handleUpdate = async () => {
    handleLoading(true)
    const text = commentText
    const ret = await putComment(ulid, { text })
    if (ret.isErr()) {
      handleToast(FetchError.Put, true)
      handleLoading(false)
      return
    }
    onUpdate(ulid, text)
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
    onDelete(ulid)
    handleModal()
  }

  const actionItems = [
    ...(onPin ? [{ icon: <IconPin size="16" />, label: isPinned ? t('comment.unpin') : t('comment.pin'), onClick: onPin }] : []),
    ...(isAuthor
      ? [
          { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEdit },
          { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true },
        ]
      : []),
  ]

  return (
    <HStack align="start" gap="4">
      <AvatarLink size={size} src={author.avatar} ulid={author.ulid} title={author.nickname} />
      <VStack gap="4" className="w_full">
        {!isEdit ? <CommentInfo comment={comment} /> : <CommentForm value={commentText} name={t('action.update')} color="green" loading={loading} onChange={handleComment} onSubmit={handleUpdate} onCancel={handleEditToggle} />}
        <HStack gap="4" className="fs_12">
          <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
          {actions}
        </HStack>
        {children}
      </VStack>
      <ActionButton open={isMenu} onMenu={handleMenu} size="s" isRound disabled={actionItems.length === 0} actionItems={actionItems} />
      <DeleteModal open={isModal} title={t('modal.commentDelete.title')} content={t('modal.commentDelete.confirm')} item={comment} loading={loading} onClose={handleModal} onAction={handleDelete} />
    </HStack>
  )
}
