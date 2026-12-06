import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postLikeQuip } from 'api/internal/media/interaction/like'
import { deleteQuip } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import ExImage from 'components/parts/ExImage'
import IconTrash from 'components/parts/Icon/Trash'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import DeleteModal from 'components/widgets/Modal/Delete'
import style from './QuipItem.module.scss'

interface Props {
  quip: QuipOut
  onDelete: (ulid: string) => void
}

export default function QuipItem(props: Props): React.JSX.Element {
  const { quip, onDelete } = props
  const { ulid, author, channel, text, images, createdAt } = quip

  const { t } = useTranslation()
  const { user } = useUser()
  const { formatTimeAgo } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(quip.isLike)
  const [likeCount, setLikeCount] = useState<number>(quip.likeCount)

  const disabled = author.ulid !== user.ulid
  const handleMenu = () => setIsMenu(!isMenu)
  const handleModal = () => setIsModal(!isModal)

  const handleLike = async () => {
    const ret = await postLikeQuip({ ulid })
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsLike(data.isLike)
    setLikeCount(data.likeCount)
  }

  const handleDelete = async () => {
    handleLoading(true)
    const ret = await deleteQuip(ulid)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Delete), true)
    onDelete(ulid)
    handleModal()
  }

  const actionItems = [{ icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleModal, danger: true }]

  return (
    <article className={style.item}>
      <HStack gap="4" align="start">
        <AvatarLink src={author.avatar} ulid={author.ulid} title={author.nickname} />
        <VStack gap="2" className="w_full">
          <div className={style.info}>
            <span className={style.name}>{author.nickname}</span>
            {channel && <span className={style.channel}>{channel.name}</span>}
            <time>{formatTimeAgo(createdAt)}</time>
          </div>
          {text && <p className={style.text}>{text}</p>}
          {images.length > 0 && (
            <div className={style.images} data-count={images.length}>
              {images.map((image) => (
                <ExImage key={image.image} src={image.image} className={style.image} />
              ))}
            </div>
          )}
          <HStack gap="4" className="fs_12">
            <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
          </HStack>
        </VStack>
        <ActionButton open={isMenu} onMenu={handleMenu} size="s" isRound disabled={disabled} actionItems={actionItems} />
      </HStack>
      <DeleteModal open={isModal} title={t('modal.quipDelete.title')} content={t('modal.quipDelete.confirm')} item={{ author, createdAt, text }} loading={loading} onClose={handleModal} onAction={handleDelete} />
    </article>
  )
}
