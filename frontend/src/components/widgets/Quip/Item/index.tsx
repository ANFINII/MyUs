import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postLikeQuip } from 'api/internal/media/interaction/like'
import { deleteQuip, deleteQuipNote, postQuipBookmark, postQuipPin, postQuipRepost } from 'api/internal/quip'
import { QuipNoteOut, QuipOut } from 'api/schema/quip'
import { FetchError, UserpageTab } from 'utils/constants/enum'
import { QUIP_IMAGE_MAX_HEIGHT, quipPoster, quipTextParts } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { toDate } from 'utils/functions/datetime'
import { removeMediaLinks } from 'utils/functions/media/common'
import { cardHrefs } from 'utils/functions/media/link'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useShare } from 'components/hooks/useShare'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ActionButton from 'components/parts/Action/Button'
import AvatarLink from 'components/parts/Avatar/Link'
import CountLike from 'components/parts/Count/Like'
import CountReply from 'components/parts/Count/Reply'
import CountRepost from 'components/parts/Count/Repost'
import ExImage from 'components/parts/ExImage'
import IconBookmark from 'components/parts/Icon/Bookmark'
import IconCopy from 'components/parts/Icon/Copy'
import IconEdit from 'components/parts/Icon/Edit'
import IconPin from 'components/parts/Icon/Pin'
import IconPlus from 'components/parts/Icon/Plus'
import IconRepost from 'components/parts/Icon/Repost'
import IconTrash from 'components/parts/Icon/Trash'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import LightBoxOverlay from 'components/widgets/LightBox/Overlay'
import LinkEmbed from 'components/widgets/Link/Embed'
import DeleteModal from 'components/widgets/Modal/Delete'
import QuipCreateModal from 'components/widgets/Modal/QuipCreate'
import QuipEditModal from 'components/widgets/Modal/QuipEdit'
import QuipNoteModal from 'components/widgets/Modal/QuipNote'
import style from './QuipItem.module.scss'

interface Props {
  quip: QuipOut
  replyCount?: number
  isDetail?: boolean
  isPinnedShown?: boolean
  isParentAuthor?: boolean
  onPin?: (pinnedAt?: Date) => void
  onReply?: (reply: QuipOut) => void
  onDelete: (ulid: string) => void
}

export default function QuipItem(props: Props): React.JSX.Element {
  const { quip, replyCount = quip.replyCount, isDetail, isPinnedShown, isParentAuthor, onPin, onReply, onDelete } = props
  const { ulid, parentUlid, createdAt, pinnedAt, author, images, reposter } = quip

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { formatDatetime, formatTimeAgo } = useDatetime()
  const { handleCopyLink } = useShare()
  const [isMenu, setIsMenu] = useState<boolean>(false)
  const [isEditModal, setIsEditModal] = useState<boolean>(false)
  const [isDeleteModal, setIsDeleteModal] = useState<boolean>(false)
  const [isNoteModal, setIsNoteModal] = useState<boolean>(false)
  const [isLike, setIsLike] = useState<boolean>(quip.isLike)
  const [likeCount, setLikeCount] = useState<number>(quip.likeCount)
  const [isRepost, setIsRepost] = useState<boolean>(quip.isRepost)
  const [isBookmark, setIsBookmark] = useState<boolean>(quip.isBookmark)
  const [isReplyModal, setIsReplyModal] = useState<boolean>(false)
  const [createdCount, setCreatedCount] = useState<number>(0)
  const [repostCount, setRepostCount] = useState<number>(quip.repostCount)
  const [menuNoteUlid, setMenuNoteUlid] = useState<string>('')
  const [zoomSrc, setZoomSrc] = useState<string>('')
  const [text, setText] = useState<string>(quip.text)
  const [editedAt, setEditedAt] = useState<Date | undefined>(quip.editedAt)
  const [notes, setNotes] = useState<QuipNoteOut[]>(quip.notes)
  const [editNote, setEditNote] = useState<QuipNoteOut>()
  const [deleteNote, setDeleteNote] = useState<QuipNoteOut>()

  const hrefs = cardHrefs(text)
  const bodyText = removeMediaLinks(text, hrefs.map((href) => ({ href })))
  const imageRows = Array.from({ length: Math.ceil(images.length / 2) }, (_, i) => images.slice(i * 2, i * 2 + 2))
  const isAuthor = author.ulid === user.ulid
  const poster = quipPoster(quip)
  const deleteAuthor = { ...author, avatar: poster.avatar, nickname: poster.name }
  const isReply = !!parentUlid
  const isCard = !isReply && !isDetail

  const handleReplies = () => router.push(`/quip/${ulid}`)
  const handleLoginToast = (content: string) => handleToast(content, false, { name: t('status.login'), href: '/account/login' })
  const handleReplyModal = () => setIsReplyModal(!isReplyModal)
  const handleReplyClick = () => (user.isActive ? handleReplyModal() : handleLoginToast(t('quip.login.reply')))
  const handleEditModal = () => setIsEditModal(!isEditModal)
  const handleDeleteModal = () => setIsDeleteModal(!isDeleteModal)
  const handleMenu = () => setIsMenu(!isMenu)
  const handleNoteModal = () => setIsNoteModal(!isNoteModal)
  const handleNoteMenu = (noteUlid: string) => () => setMenuNoteUlid(menuNoteUlid === noteUlid ? '' : noteUlid)
  const handleNoteEdit = (note: QuipNoteOut) => () => setEditNote(note)
  const handleNoteEditClose = () => setEditNote(undefined)
  const handleNoteDeleteModal = (note: QuipNoteOut) => () => setDeleteNote(note)
  const handleNoteDeleteClose = () => setDeleteNote(undefined)
  const handleZoom = (src: string) => () => setZoomSrc(src)
  const handleZoomClose = () => setZoomSrc('')

  const handleCard = (e: React.MouseEvent<HTMLElement>) => {
    if (!isCard || (e.target as HTMLElement).closest('a, button, img') || window.getSelection()?.toString()) return
    handleReplies()
  }

  const handleReply = (reply: QuipOut) => {
    setIsReplyModal(false)
    handleToast(t('quip.reply.done'), false)
    if (onReply) return onReply(reply)
    setCreatedCount(createdCount + 1)
  }

  const handleBookmark = async () => {
    const ret = await postQuipBookmark(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsBookmark(data.isBookmark)
    handleToast(t(data.isBookmark ? 'quip.bookmark.added' : 'quip.bookmark.removed'), false)
  }

  const handlePin = async () => {
    const ret = await postQuipPin(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    onPin?.(ret.value.isPinned ? toDate() : undefined)
  }

  const handleLike = async () => {
    if (!user.isActive) return handleLoginToast(t('quip.login.like'))
    const ret = await postLikeQuip({ ulid })
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsLike(data.isLike)
    setLikeCount(data.likeCount)
  }

  const handleRepost = async () => {
    if (!user.isActive) return handleLoginToast(t('quip.login.repost'))
    const ret = await postQuipRepost(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    const data = ret.value
    setIsRepost(data.isRepost)
    setRepostCount(data.repostCount)
    handleToast(t(data.isRepost ? 'quip.repost.added' : 'quip.repost.canceled'), false)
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

  const handleDelete = async () => {
    handleLoading(true)
    const ret = await deleteQuip(ulid)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Delete), true)
    onDelete(ulid)
    handleDeleteModal()
  }

  const actionItems = [
    { icon: <IconCopy size="16" />, label: t('action.copyLink'), onClick: () => handleCopyLink(`/quip/${ulid}`) },
    ...(isAuthor && !isReply
      ? [
          ...(onPin ? [{ icon: <IconPin size="16" />, label: pinnedAt ? t('quip.unpin') : t('quip.pin'), onClick: handlePin }] : []),
          { icon: <IconPlus size="16" />, label: t('quip.note.add'), onClick: handleNoteModal },
        ]
      : []),
    ...(isAuthor ? [{ icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleEditModal }] : []),
    ...(isAuthor || isParentAuthor ? [{ icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleDeleteModal, danger: true }] : []),
  ]

  const noteActionItems = (note: QuipNoteOut) => [
    { icon: <IconEdit size="16" />, label: t('action.edit'), onClick: handleNoteEdit(note) },
    { icon: <IconTrash size="16" />, label: t('action.delete'), onClick: handleNoteDeleteModal(note), danger: true },
  ]

  return (
    <>
      <article className={cx(style.item, isCard && !reposter && style.card)} onClick={reposter ? undefined : handleCard}>
        {isPinnedShown && pinnedAt && (
          <div className={style.reposter}>
            <IconPin size="14" />
            <span>{t('quip.pinned')}</span>
          </div>
        )}
        {reposter && (
          <div className={style.reposter}>
            <IconRepost size="14" />
            <span>{t('quip.reposted', { nickname: reposter.nickname })}</span>
          </div>
        )}
        <div className={cx(reposter && style.repost_box, reposter && isCard && style.card)} onClick={reposter ? handleCard : undefined}>
          <div className={style.row}>
            <div className={style.side}>
              <AvatarLink src={poster.avatar} ulid={author.ulid} channelUlid={poster.channelUlid} title={poster.name} tab={UserpageTab.Quip} />
              {notes.length > 0 && <div className={style.line} />}
            </div>
            <VStack gap="2" className={cx(style.body, notes.length > 0 && style.has_next)}>
              <div className={style.info}>
                <span className={style.name}>{poster.name}</span>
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
              {hrefs.map((href) => (
                <div key={href} className={style.media}>
                  <LinkEmbed href={href} isLarge />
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
                          <ExImage src={image.thumbnail} className={style.image} onClick={handleZoom(image.image)} />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
              <HStack className={cx(style.actions, 'fs_16')}>
                {!isReply && (
                  <>
                    <CountReply size="18" count={replyCount + createdCount} label={t('quip.reply.submit')} onClick={handleReplyClick} onCount={handleReplies} />
                    <CountRepost isRepost={isRepost} disable={isAuthor} size="18" count={repostCount} label={t(isRepost ? 'quip.repost.cancel' : 'quip.repost.add')} onClick={handleRepost} />
                  </>
                )}
                <CountLike isRing label={t(isLike ? 'quip.like.cancel' : 'quip.like.add')} isLike={isLike} count={likeCount} onClick={handleLike} />
                {!isReply && user.isActive && (
                  <button type="button" className={cx(style.bookmark, isBookmark && style.on)} aria-label={t(isBookmark ? 'quip.bookmark.remove' : 'quip.bookmark.add')} onClick={handleBookmark}>
                    <IconBookmark size="15" type={isBookmark ? 'on' : 'off'} />
                    <span className={style.tip}>{t(isBookmark ? 'quip.bookmark.remove' : 'quip.bookmark.add')}</span>
                  </button>
                )}
              </HStack>
            </VStack>
            <ActionButton open={isMenu} onMenu={handleMenu} size="m" isRound isOnGray actionItems={actionItems} />
          </div>
          {notes.map((note, index) => (
            <div key={note.ulid} className={style.row}>
              <div className={style.side}>
                <AvatarLink size="s" src={poster.avatar} ulid={author.ulid} channelUlid={poster.channelUlid} title={poster.name} tab={UserpageTab.Quip} />
                {index < notes.length - 1 && <div className={style.line} />}
              </div>
              <VStack gap="1" className={cx(style.body, index < notes.length - 1 && style.has_next)}>
                <div className={style.note_info}>
                  <span className={style.name}>{poster.name}</span>
                  <span>{t('quip.note.label')}</span>
                  <time title={formatDatetime(note.createdAt)}>{formatTimeAgo(note.createdAt)}</time>
                </div>
                <p className={style.text}>{note.text}</p>
              </VStack>
              {isAuthor && <ActionButton open={menuNoteUlid === note.ulid} onMenu={handleNoteMenu(note.ulid)} size="s" isRound isOnGray actionItems={noteActionItems(note)} />}
            </div>
          ))}
        </div>
      </article>
      {zoomSrc !== '' && <LightBoxOverlay src={zoomSrc} onClose={handleZoomClose} />}
      <QuipEditModal open={isEditModal} ulid={ulid} text={text} hasImage={images.length > 0} onClose={handleEditModal} onUpdate={handleUpdate} />
      <QuipNoteModal open={isNoteModal} ulid={ulid} onClose={handleNoteModal} onSave={handleNoteCreate} />
      {editNote && <QuipNoteModal key={editNote.ulid} open ulid={ulid} note={editNote} onClose={handleNoteEditClose} onSave={handleNoteUpdate} />}
      {deleteNote && (
        <DeleteModal
          open
          title={t('modal.quipNoteDelete.title')}
          content={t('modal.quipNoteDelete.confirm')}
          item={{ author: deleteAuthor, createdAt: deleteNote.createdAt, text: deleteNote.text }}
          loading={loading}
          onClose={handleNoteDeleteClose}
          onAction={handleNoteDelete}
        />
      )}
      <DeleteModal
        open={isDeleteModal}
        title={t('modal.quipDelete.title')}
        content={t('modal.quipDelete.confirm')}
        item={{ author: deleteAuthor, createdAt, text }}
        loading={loading}
        onClose={handleDeleteModal}
        onAction={handleDelete}
      />
      {isReplyModal && <QuipCreateModal open parent={quip} onClose={handleReplyModal} onCreate={handleReply} />}
    </>
  )
}
