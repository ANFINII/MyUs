import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postLikeQuip } from 'api/internal/media/interaction/like'
import { deleteQuip, deleteQuipNote, postQuipRepost } from 'api/internal/quip'
import { QuipNoteOut, QuipOut } from 'api/schema/quip'
import { FetchError, UserpageTab } from 'utils/constants/enum'
import { QUIP_IMAGE_MAX_HEIGHT, quipTextParts } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { linkItems, removeMediaLinks } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import CountRepost from 'components/parts/Count/Repost'
import ExImage from 'components/parts/ExImage'
import IconCopy from 'components/parts/Icon/Copy'
import IconEdit from 'components/parts/Icon/Edit'
import IconPlus from 'components/parts/Icon/Plus'
import IconRepost from 'components/parts/Icon/Repost'
import IconTrash from 'components/parts/Icon/Trash'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import LightBoxOverlay from 'components/widgets/LightBox/Overlay'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import PageLink from 'components/widgets/Media/Link/Page'
import DeleteModal from 'components/widgets/Modal/Delete'
import QuipEditModal from 'components/widgets/Modal/QuipEdit'
import QuipNoteModal from 'components/widgets/Modal/QuipNote'
import style from './QuipItem.module.scss'

interface Props {
  quip: QuipOut
  onDelete: (ulid: string) => void
}

export default function QuipItem(props: Props): React.JSX.Element {
  const { quip, onDelete } = props
  const { ulid, createdAt, author, images, channel, reposter } = quip

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { formatDatetime, formatTimeAgo } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isEditModal, setIsEditModal] = useState<boolean>(false)
  const [isDeleteModal, setIsDeleteModal] = useState<boolean>(false)
  const [isNoteModal, setIsNoteModal] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(quip.isLike)
  const [likeCount, setLikeCount] = useState<number>(quip.likeCount)
  const [isRepost, setIsRepost] = useState<boolean>(quip.isRepost)
  const [repostCount, setRepostCount] = useState<number>(quip.repostCount)
  const [menuNoteUlid, setMenuNoteUlid] = useState<string>('')
  const [zoomSrc, setZoomSrc] = useState<string>('')
  const [text, setText] = useState<string>(quip.text)
  const [editedAt, setEditedAt] = useState<Date | undefined>(quip.editedAt)
  const [notes, setNotes] = useState<QuipNoteOut[]>(quip.notes)
  const [editNote, setEditNote] = useState<QuipNoteOut>()
  const [deleteNote, setDeleteNote] = useState<QuipNoteOut>()

  const links = linkItems(text)
  const bodyText = removeMediaLinks(text, links.map((link) => link.item))
  const imageRows = Array.from({ length: Math.ceil(images.length / 2) }, (_, i) => images.slice(i * 2, i * 2 + 2))
  const isAuthor = author.ulid === user.ulid

  const handleMenu = () => setIsMenu(!isMenu)
  const handleEditModal = () => setIsEditModal(!isEditModal)
  const handleDeleteModal = () => setIsDeleteModal(!isDeleteModal)
  const handleNoteModal = () => setIsNoteModal(!isNoteModal)
  const handleNoteMenu = (noteUlid: string) => () => setMenuNoteUlid(menuNoteUlid === noteUlid ? '' : noteUlid)
  const handleZoom = (src: string) => () => setZoomSrc(src)
  const handleZoomClose = () => setZoomSrc('')
  const handleNoteEdit = (note: QuipNoteOut) => () => setEditNote(note)
  const handleNoteEditClose = () => setEditNote(undefined)
  const handleNoteDeleteModal = (note: QuipNoteOut) => () => setDeleteNote(note)
  const handleNoteDeleteClose = () => setDeleteNote(undefined)

  const handleLike = async () => {
    const ret = await postLikeQuip({ ulid })
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsLike(data.isLike)
    setLikeCount(data.likeCount)
  }

  const handleRepost = async () => {
    const ret = await postQuipRepost(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsRepost(data.isRepost)
    setRepostCount(data.repostCount)
  }

  const handleUpdate = (data: QuipOut) => {
    setText(data.text)
    setEditedAt(data.editedAt)
    setIsEditModal(false)
  }

  const handleNoteCreate = (items: QuipNoteOut[]) => {
    setNotes(items)
    setIsNoteModal(false)
  }

  const handleNoteUpdate = (items: QuipNoteOut[]) => {
    setNotes(items)
    setEditNote(undefined)
  }

  const handleNoteDelete = async () => {
    if (!deleteNote) return
    handleLoading(true)
    const ret = await deleteQuipNote(ulid, deleteNote.ulid)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Delete), true)
    setNotes(notes.filter((n) => n.ulid !== deleteNote.ulid))
    setDeleteNote(undefined)
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(router.buildUrl(`/quip/${ulid}`))
      handleToast('share.copied', false)
    } catch {
      handleToast('share.failed', true)
    }
  }

  const handleDelete = async () => {
    handleLoading(true)
    const ret = await deleteQuip(ulid)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Delete), true)
    onDelete(ulid)
    handleDeleteModal()
  }

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyLink'), onClick: handleCopyLink },
    ...(isAuthor
      ? [
          { icon: <IconPlus size="16" />, label: t('quip.note.add'), onClick: handleNoteModal },
          { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEditModal },
          { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleDeleteModal, danger: true },
        ]
      : []),
  ]

  const noteActionItems = (note: QuipNoteOut) => [
    { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleNoteEdit(note) },
    { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleNoteDeleteModal(note), danger: true },
  ]

  return (
    <article className={style.item}>
      {reposter && (
        <div className={style.reposter}>
          <IconRepost size="14" />
          <span>{t('quip.reposted', { nickname: reposter.nickname })}</span>
        </div>
      )}
      <div className={cx(reposter && style.repost_box)}>
        <div className={style.row}>
          <div className={style.side}>
            <AvatarLink src={author.avatar} ulid={author.ulid} title={author.nickname} tab={UserpageTab.Quip} />
            {notes.length > 0 && <div className={style.line} />}
          </div>
          <VStack gap="2" className={cx(style.body, notes.length > 0 && style.has_next)}>
            <div className={style.info}>
              <span className={style.name}>{author.nickname}</span>
              {channel && <span className={style.channel}>{channel.name}</span>}
              <time>{formatTimeAgo(createdAt)}</time>
              {editedAt && <time title={formatDatetime(editedAt)}>{t('quip.edited')}</time>}
            </div>
            {bodyText && (
              <p className={style.text}>
                {quipTextParts(bodyText).map((part, index) =>
                  part.hashtag ? (
                    <Link key={index} href={`/quip?hashtag=${encodeURIComponent(part.hashtag)}`} className={style.hashtag}>
                      {part.text}
                    </Link>
                  ) : (
                    part.text
                  ),
                )}
              </p>
            )}
            {links.map((link) => (
              <div key={link.item.href} className={style.media}>
                {link.kind === 'media' && <MediaLink item={link.item} />}
                {link.kind === 'page' && <PageLink item={link.item} />}
                {link.kind === 'external' && <ExternalLink item={link.item} />}
              </div>
            ))}
            {images.length > 0 && (
              <div className={style.images}>
                {imageRows.map((row) => (
                  <div key={row[0]?.image} className={style.image_row}>
                    {row.map((image) => (
                      <div
                        key={image.image}
                        className={style.image_box}
                        style={{
                          flexGrow: image.width / image.height,
                          aspectRatio: `${image.width} / ${image.height}`,
                          maxWidth: `${QUIP_IMAGE_MAX_HEIGHT * (image.width / image.height)}px`,
                        }}
                      >
                        <ExImage src={image.image} className={style.image} onClick={handleZoom(image.image)} />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
            <HStack className={cx(style.actions, 'fs_16')}>
              <CountRepost isRepost={isRepost} size="18" disable={!user.isActive || isAuthor} count={repostCount} title={t('quip.repost')} onClick={handleRepost} />
              <CountLike isLike={isLike} disable={!user.isActive} count={likeCount} onClick={handleLike} />
            </HStack>
          </VStack>
          <ActionButton open={isMenu} onMenu={handleMenu} size="m" isRound isOnGray actionItems={actionItems} />
        </div>
        {notes.map((note, index) => (
          <div key={note.ulid} className={style.row}>
            <div className={style.side}>
              <AvatarLink size="s" src={author.avatar} ulid={author.ulid} title={author.nickname} tab={UserpageTab.Quip} />
              {index < notes.length - 1 && <div className={style.line} />}
            </div>
            <VStack gap="1" className={cx(style.body, index < notes.length - 1 && style.has_next)}>
              <div className={style.note_info}>
                <span className={style.name}>{author.nickname}</span>
                <span>{t('quip.note.label')}</span>
                <time title={formatDatetime(note.createdAt)}>{formatTimeAgo(note.createdAt)}</time>
              </div>
              <p className={style.text}>{note.text}</p>
            </VStack>
            {isAuthor && <ActionButton open={menuNoteUlid === note.ulid} onMenu={handleNoteMenu(note.ulid)} size="s" isRound isOnGray actionItems={noteActionItems(note)} />}
          </div>
        ))}
      </div>
      {zoomSrc !== '' && <LightBoxOverlay src={zoomSrc} onClose={handleZoomClose} />}
      <QuipEditModal open={isEditModal} ulid={ulid} text={text} hasImage={images.length > 0} onClose={handleEditModal} onUpdate={handleUpdate} />
      <QuipNoteModal open={isNoteModal} ulid={ulid} onClose={handleNoteModal} onSave={handleNoteCreate} />
      {editNote && <QuipNoteModal key={editNote.ulid} open ulid={ulid} note={editNote} onClose={handleNoteEditClose} onSave={handleNoteUpdate} />}
      {deleteNote && (
        <DeleteModal
          open
          title={t('modal.quipNoteDelete.title')}
          content={t('modal.quipNoteDelete.confirm')}
          item={{ author, createdAt: deleteNote.createdAt, text: deleteNote.text }}
          loading={loading}
          onClose={handleNoteDeleteClose}
          onAction={handleNoteDelete}
        />
      )}
      <DeleteModal
        open={isDeleteModal}
        title={t('modal.quipDelete.title')}
        content={t('modal.quipDelete.confirm')}
        item={{ author, createdAt, text }}
        loading={loading}
        onClose={handleDeleteModal}
        onAction={handleDelete}
      />
    </article>
  )
}
