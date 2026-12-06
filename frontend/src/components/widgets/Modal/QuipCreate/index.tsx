import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { ImageItem } from 'types/internal/media/common'
import { postQuip } from 'api/internal/quip'
import { QuipCreateIn, QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_IMAGE_MAX, QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import ImageListEditor from 'components/widgets/ImageListEditor'
import style from './QuipCreate.module.scss'

interface Props {
  open: boolean
  onClose: () => void
  onCreate: (quip: QuipOut) => void
}

export default function QuipCreateModal(props: Props): React.JSX.Element {
  const { open, onClose, onCreate } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>('')
  const [images, setImages] = useState<ImageItem[]>([])

  const isEmpty = !text.trim() && images.length === 0
  const isOver = text.length > QUIP_TEXT_MAX

  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver) return
    handleLoading(true)
    const request: QuipCreateIn = { channelUlid: '', parentUlid: '', text, images: images.flatMap((i) => (i.file ? [i.file] : [])) }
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
      title={t('quip.create')}
      actions={[
        { name: t('quip.submit'), color: 'blue', loading, disabled: isEmpty || isOver, onClick: handleSubmit },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <HStack gap="4" align="start">
        <AvatarLink src={user.avatar} ulid={user.ulid} title={user.nickname} />
        <VStack gap="2" className="w_full">
          <TextareaLine name="text" placeholder={t('quip.placeholder')} value={text} height={96} autoFocus onChange={handleText} onSubmit={handleSubmit} />
          <ImageListEditor label={t('quip.image.label')} addLabel={t('quip.image.add')} hint={t('quip.image.hint', { count: QUIP_IMAGE_MAX })} items={images} max={QUIP_IMAGE_MAX} onChange={setImages} />
          <span className={cx(style.count, isOver && style.over)}>
            {text.length} / {QUIP_TEXT_MAX}
          </span>
        </VStack>
      </HStack>
    </Modal>
  )
}
