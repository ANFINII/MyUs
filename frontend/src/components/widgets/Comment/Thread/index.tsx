import { ChangeEvent, SetStateAction, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Reply } from 'types/internal/comment'
import { LikeCommentIn } from 'types/internal/user'
import { putComment, deleteComment } from 'api/internal/comment'
import { postLikeComment } from 'api/internal/user'
import { FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import IconEdit from 'components/parts/Icon/Edit'
import IconTrash from 'components/parts/Icon/Trash'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import CommentDeleteModal from 'components/widgets/Modal/CommentDelete'
import CommentForm from '../Form'
import CommentInfo from '../Info'

interface Props {
  reply: Reply
  setReplys: (value: SetStateAction<Reply[]>) => void
}

export default function CommentThread(props: Props): React.JSX.Element {
  const { reply, setReplys } = props
  const { ulid, author, text } = reply

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(reply.isCommentLike)
  const [likeCount, setLikeCount] = useState<number>(reply.likeCount)
  const [commentText, setCommentText] = useState<string>('')

  const disabled = author.ulid !== user.ulid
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
    setReplys((prev) => prev.map((c) => (c.ulid === ulid ? { ...c, text } : c)))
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
    setReplys((prev) => prev.filter((c) => c.ulid !== ulid))
    handleLoading(false)
    handleModal()
  }

  const actionItems = [
    { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEdit },
    { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true },
  ]

  return (
    <HStack gap="4" align="start">
      <AvatarLink size="s" src={author.avatar} ulid={author.ulid} title={author.nickname} />
      <VStack gap="4" className="w_full">
        {!isEdit ? <CommentInfo comment={reply} /> : <CommentForm value={commentText} name={t('action.update')} color="green" loading={loading} onChange={handleComment} onSubmit={handleUpdate} onCancel={handleEditToggle} />}
        <div className="fs_12">
          <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
        </div>
      </VStack>
      <ActionButton open={isMenu} onMenu={handleMenu} isRound disabled={disabled} actionItems={actionItems} />
      <CommentDeleteModal open={isModal} onClose={handleModal} onAction={handleDelete} loading={loading} comment={reply} />
    </HStack>
  )
}
