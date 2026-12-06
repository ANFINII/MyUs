import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { putQuip } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Textarea from 'components/parts/Input/Textarea'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import style from './QuipEdit.module.scss'
import quipStyle from '../../Quip/Quip.module.scss'

interface Props {
  open: boolean
  ulid: string
  text: string
  hasImage: boolean
  onClose: () => void
  onUpdate: (quip: QuipOut) => void
}

export default function QuipEditModal(props: Props): React.JSX.Element {
  const { open, ulid, text: current, hasImage, onClose, onUpdate } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>(current)

  const isEmpty = !text.trim() && !hasImage
  const isOver = text.length > QUIP_TEXT_MAX
  const isSame = text.trim() === current

  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)

  const handleClose = () => {
    setText(current)
    onClose()
  }

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver || isSame) return
    handleLoading(true)
    const ret = await putQuip(ulid, { text })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    onUpdate(ret.value)
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('quip.edit.title')}
      actions={[
        { name: t('action.save'), color: 'blue', loading, disabled: isEmpty || isOver || isSame, onClick: handleSubmit },
        { name: t('action.cancel'), color: 'white', onClick: handleClose },
      ]}
    >
      <VStack gap="2">
        <Textarea key={String(open)} label={t('quip.content')} name="content" placeholder={t('quip.placeholder')} value={text} className={quipStyle.content} onChange={handleText} />
        <span className={cx(style.count, isOver && style.over)}>
          {text.length} / {QUIP_TEXT_MAX}
        </span>
      </VStack>
    </Modal>
  )
}
