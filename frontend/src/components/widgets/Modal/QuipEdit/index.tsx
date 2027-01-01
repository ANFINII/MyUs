import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { putQuip } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { quipTextLength } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import QuipEditor from 'components/widgets/Quip/Editor'
import style from './QuipEdit.module.scss'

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
  const textLength = quipTextLength(text)
  const isOver = textLength > QUIP_TEXT_MAX
  const isSame = text.trim() === current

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
      isBackLocked
      actions={[
        { name: t('action.save'), color: 'blue', loading, disabled: isEmpty || isOver || isSame, onClick: handleSubmit },
        { name: t('action.cancel'), color: 'white', onClick: handleClose },
      ]}
    >
      <VStack gap="2">
        <QuipEditor key={String(open)} label={t('quip.content')} value={text} placeholder={t('quip.placeholder')} onChange={setText} />
        <span className={cx(style.count, isOver && style.over)}>
          {textLength} / {QUIP_TEXT_MAX}
        </span>
      </VStack>
    </Modal>
  )
}
