import { ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { getMediasMe } from 'api/internal/media/list'
import { postQuip } from 'api/internal/quip'
import { ChannelOut } from 'api/schema/channel'
import { MediaMeOut } from 'api/schema/media'
import { QuipCreateIn, QuipOut } from 'api/schema/quip'
import { FetchError, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { QUIP_IMAGE_MAX, QUIP_MEDIA_PAGE_SIZE, QUIP_TEXT_MAX, quipPoster } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { MEDIA_LINK_MAX, mediaLinkItems, quipTextLength } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import ButtonCircle from 'components/parts/Button/Circle'
import IconCollectionPlay from 'components/parts/Icon/CollectionPlay'
import IconPicture from 'components/parts/Icon/Picture'
import Select from 'components/parts/Input/Select'
import Modal from 'components/parts/Modal'
import ImageListEditor from 'components/widgets/ImageListEditor'
import QuipMediaModal from 'components/widgets/Modal/QuipMedia'
import QuipEditor from 'components/widgets/Quip/Editor'
import style from './QuipCreate.module.scss'

interface Props {
  open: boolean
  channels?: ChannelOut[]
  text?: string
  parent?: QuipOut
  onClose: () => void
  onCreate: (quip: QuipOut) => void
}

export default function QuipCreateModal(props: Props): React.JSX.Element {
  const { open, channels = [], text: initText = '', parent, onClose, onCreate } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { loading: isMediaLoading, handleLoading: handleMediaLoading } = useLoading()
  const { formatTimeAgo } = useDatetime()
  const mediaRequestRef = useRef<number>(0)
  const imageRef = useRef<HTMLInputElement>(null)
  const [channelUlid, setChannelUlid] = useState<string>('')
  const [text, setText] = useState<string>(initText)
  const [editorKey, setEditorKey] = useState<number>(0)
  const [isMediaModal, setIsMediaModal] = useState<boolean>(false)
  const [mediaType, setMediaType] = useState<MediaType>(MediaType.Video)
  const [mediaSearch, setMediaSearch] = useState<string>('')
  const [mediaQuery, setMediaQuery] = useState<string>('')
  const [mediaOffset, setMediaOffset] = useState<number>(0)
  const [isMediaMore, setIsMediaMore] = useState<boolean>(false)
  const [images, setImages] = useState<ImageItem[]>([])
  const [mediaItems, setMediaItems] = useState<MediaMeOut[]>([])

  const channelOptions = [{ label: t('quip.channel.personal', { nickname: user.nickname }), value: '' }, ...channels.map((c) => ({ label: c.name, value: c.ulid }))]
  const isReply = !!parent
  const channel = channels.find((c) => c.ulid === channelUlid)
  const poster = channel ?? { name: user.nickname, avatar: user.avatar }
  const parentPoster = parent && quipPoster(parent)
  const isEmpty = !text.trim() && images.length === 0
  const textLength = quipTextLength(text)
  const isOver = textLength > QUIP_TEXT_MAX
  const attachedUlids = mediaLinkItems(text).map((item) => item.ulid)

  const handleImage = () => imageRef.current?.click()
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)

  const fetchMedias = async (type: MediaType, offset: number, search: string) => {
    const requestId = mediaRequestRef.current + 1
    mediaRequestRef.current = requestId
    if (offset === 0) setMediaItems([])
    handleMediaLoading(true)
    const ret = await getMediasMe(type, { search, limit: QUIP_MEDIA_PAGE_SIZE, offset })
    if (requestId !== mediaRequestRef.current) return
    handleMediaLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    const items = ret.value.items.filter((item) => item.isPublished)
    setMediaQuery(search)
    setMediaItems(offset === 0 ? items : [...mediaItems, ...items])
    setMediaOffset(offset + ret.value.items.length)
    setIsMediaMore(ret.value.items.length === QUIP_MEDIA_PAGE_SIZE)
  }

  const handleMediaSearchChange = (e: ChangeEvent<HTMLInputElement>) => setMediaSearch(e.target.value)
  const handleMediaSearch = () => fetchMedias(mediaType, 0, mediaSearch)
  const handleMediaMore = () => fetchMedias(mediaType, mediaOffset, mediaQuery)

  const handleMediaModal = async () => {
    setIsMediaModal(!isMediaModal)
    if (!isMediaModal && mediaItems.length === 0) await fetchMedias(mediaType, 0, mediaSearch)
  }

  const handleMediaTab = async (type: MediaType) => {
    setMediaType(type)
    await fetchMedias(type, 0, mediaSearch)
  }

  const handleMediaSelect = (item: MediaMeOut) => {
    const url = router.buildUrl(`/media/${mediaPathMap[mediaType]}/${item.ulid}`)
    setText(text ? `${text}\n${url}` : url)
    setEditorKey(editorKey + 1)
    setIsMediaModal(false)
  }

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver) return
    handleLoading(true)
    const request: QuipCreateIn = { channelUlid, parentUlid: parent?.ulid ?? '', text, images: images.flatMap((i) => (i.file ? [i.file] : [])) }
    const ret = await postQuip(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    onCreate(ret.value)
    setText(initText)
    setImages([])
  }

  const footer = (
    <div className={style.tools}>
      <ButtonCircle title={t('quip.media.title')} icon={<IconCollectionPlay size="18" />} background="white" disabled={attachedUlids.length >= MEDIA_LINK_MAX} className={style.tool} onClick={handleMediaModal} />
      <ButtonCircle title={t('quip.image.add')} icon={<IconPicture size="18" />} background="white" disabled={images.length >= QUIP_IMAGE_MAX} className={style.tool} onClick={handleImage} />
      <span className={cx(style.count, isOver && style.over)}>
        {textLength} / {QUIP_TEXT_MAX}
      </span>
      <Button name={isReply ? t('quip.reply.submit') : t('quip.submit')} color="blue" size="s" loading={loading} disabled={isEmpty || isOver} onClick={handleSubmit} />
    </div>
  )

  return (
    <>
      <Modal open={open} onClose={onClose} title={isReply ? t('quip.reply.label') : t('quip.create')} footer={footer}>
        {parent && parentPoster && (
          <div className={style.parent}>
            <div className={style.side}>
              <Avatar src={parentPoster.avatar} title={parentPoster.name} size="40" color="grey" />
              <div className={style.line} />
            </div>
            <div className={style.body}>
              <div className={style.info}>
                <span className={style.name}>{parentPoster.name}</span>
                <time>{formatTimeAgo(parent.createdAt)}</time>
              </div>
              <p className={style.text}>{parent.text}</p>
              <p className={style.to}>{t('quip.reply.to', { nickname: parentPoster.name })}</p>
            </div>
          </div>
        )}
        <div className={style.compose}>
          <Avatar src={poster.avatar} title={poster.name} size="40" color="grey" />
          <div className={style.body}>
            {!isReply && channels.length > 0 && <Select aria-label={t('quip.channel.label')} value={channelUlid} name="channelUlid" size="s" isRound options={channelOptions} onChange={handleChannel} />}
            <QuipEditor key={`${open}-${editorKey}`} value={text} isPlain placeholder={isReply ? t('quip.reply.placeholder') : t('quip.placeholder')} onChange={setText} />
            <ImageListEditor inputRef={imageRef} items={images} max={QUIP_IMAGE_MAX} onChange={setImages} />
          </div>
        </div>
      </Modal>
      <QuipMediaModal
        open={isMediaModal}
        mediaType={mediaType}
        search={mediaSearch}
        items={mediaItems}
        attachedUlids={attachedUlids}
        isMore={isMediaMore}
        loading={isMediaLoading}
        onTab={handleMediaTab}
        onSearchChange={handleMediaSearchChange}
        onSearch={handleMediaSearch}
        onMore={handleMediaMore}
        onSelect={handleMediaSelect}
        onClose={handleMediaModal}
      />
    </>
  )
}
