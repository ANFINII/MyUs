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
import { QUIP_IMAGE_MAX, QUIP_MEDIA_PAGE_SIZE, QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { MEDIA_LINK_MAX, mediaLinkItems, quipTextLength } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import Select from 'components/parts/Input/Select'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import QuipMediaModal from 'components/widgets/Modal/QuipMedia'
import QuipEditor from 'components/widgets/Quip/Editor'
import style from './QuipCreate.module.scss'

interface Props {
  open: boolean
  channels?: ChannelOut[]
  text?: string
  onClose: () => void
  onCreate: (quip: QuipOut) => void
}

export default function QuipCreateModal(props: Props): React.JSX.Element {
  const { open, channels = [], text: initialText = '', onClose, onCreate } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const router = useRouter()
  const { loading, handleLoading } = useLoading()
  const { loading: isMediaLoading, handleLoading: handleMediaLoading } = useLoading()
  const [channelUlid, setChannelUlid] = useState<string>('')
  const [text, setText] = useState<string>(initialText)
  const [images, setImages] = useState<ImageItem[]>([])
  const [editorKey, setEditorKey] = useState<number>(0)
  const [isMediaModal, setIsMediaModal] = useState<boolean>(false)
  const [mediaType, setMediaType] = useState<MediaType>(MediaType.Video)
  const [mediaItems, setMediaItems] = useState<MediaMeOut[]>([])
  const mediaRequestRef = useRef<number>(0)
  const [mediaSearch, setMediaSearch] = useState<string>('')
  const [mediaQuery, setMediaQuery] = useState<string>('')
  const [mediaOffset, setMediaOffset] = useState<number>(0)
  const [isMediaMore, setIsMediaMore] = useState<boolean>(false)

  const channelOptions = [{ label: t('quip.channel.personal', { nickname: user.nickname }), value: '' }, ...channels.map((c) => ({ label: c.name, value: c.ulid }))]
  const isEmpty = !text.trim() && images.length === 0
  const textLength = quipTextLength(text)
  const isOver = textLength > QUIP_TEXT_MAX
  const attachedUlids = mediaLinkItems(text).map((item) => item.ulid)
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
    const request: QuipCreateIn = { channelUlid, parentUlid: '', text, images: images.flatMap((i) => (i.file ? [i.file] : [])) }
    const ret = await postQuip(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    onCreate(ret.value)
    setText(initialText)
    setImages([])
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={t('quip.create')}
        actions={[
          { name: t('quip.submit'), color: 'blue', loading, disabled: isEmpty || isOver, onClick: handleSubmit },
          { name: t('action.cancel'), color: 'white', onClick: onClose },
        ]}
      >
        <VStack gap="4">
          {channels.length > 0 && <Select label={t('quip.channel.label')} name="channelUlid" value={channelUlid} options={channelOptions} full onChange={handleChannel} />}
          <QuipEditor key={`${open}-${editorKey}`} label={t('quip.content')} placeholder={t('quip.placeholder')} value={text} onChange={setText} />
          <div className={style.attach}>
            <Button color="white" size="s" name={t('quip.media.title')} disabled={attachedUlids.length >= MEDIA_LINK_MAX} onClick={handleMediaModal} />
            <span className={style.attach_count}>{t('quip.media.count', { count: attachedUlids.length, max: MEDIA_LINK_MAX })}</span>
          </div>
          <ImageListEditor label={t('quip.image.label')} addLabel={t('quip.image.add')} hint={t('quip.image.hint', { count: QUIP_IMAGE_MAX })} items={images} max={QUIP_IMAGE_MAX} onChange={setImages} />
          <span className={cx(style.count, isOver && style.over)}>
            {textLength} / {QUIP_TEXT_MAX}
          </span>
        </VStack>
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
