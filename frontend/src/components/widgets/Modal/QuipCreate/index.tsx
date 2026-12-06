import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postQuip } from 'api/internal/quip'
import { ChannelOut } from 'api/schema/channel'
import { QuipCreateIn, QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_IMAGE_MAX, QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import style from './QuipCreate.module.scss'
import quipStyle from '../../Quip/Quip.module.scss'

interface Props {
  open: boolean
  parentUlid?: string
  channels?: ChannelOut[]
  onClose: () => void
  onCreate: (quip: QuipOut) => void
}

export default function QuipCreateModal(props: Props): React.JSX.Element {
  const { open, parentUlid = '', channels = [], onClose, onCreate } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [channelUlid, setChannelUlid] = useState<string>('')
  const [text, setText] = useState<string>('')
  const [images, setImages] = useState<ImageItem[]>([])

  const channelOptions = [{ label: t('quip.channel.personal', { nickname: user.nickname }), value: '' }, ...channels.map((c) => ({ label: c.name, value: c.ulid }))]
  const isEmpty = !text.trim() && images.length === 0
  const isOver = text.length > QUIP_TEXT_MAX

  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver) return
    handleLoading(true)
    const request: QuipCreateIn = { channelUlid, parentUlid, text, images: images.flatMap((i) => (i.file ? [i.file] : [])) }
    const ret = await postQuip(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    onCreate(ret.value)
    setText('')
    setImages([])
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={parentUlid ? t('quip.reply.title') : t('quip.create')}
      actions={[
        { name: parentUlid ? t('quip.reply.submit') : t('quip.submit'), color: 'blue', loading, disabled: isEmpty || isOver, onClick: handleSubmit },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <VStack gap="4">
        {!parentUlid && channels.length > 0 && <SelectBox label={t('quip.channel.label')} name="channelUlid" value={channelUlid} options={channelOptions} onChange={handleChannel} />}
        <Textarea key={String(open)} label={t('quip.content')} name="content" placeholder={parentUlid ? t('quip.reply.placeholder') : t('quip.placeholder')} value={text} className={quipStyle.content} onChange={handleText} />
        <ImageListEditor label={t('quip.image.label')} addLabel={t('quip.image.add')} hint={t('quip.image.hint', { count: QUIP_IMAGE_MAX })} items={images} max={QUIP_IMAGE_MAX} onChange={setImages} />
        <span className={cx(style.count, isOver && style.over)}>
          {text.length} / {QUIP_TEXT_MAX}
        </span>
      </VStack>
    </Modal>
  )
}
