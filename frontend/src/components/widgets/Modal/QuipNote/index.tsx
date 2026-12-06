import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postQuipNote, putQuipNote } from 'api/internal/quip'
import { QuipNoteOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_TEXT_MAX } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Textarea from 'components/parts/Input/Textarea'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import style from './QuipNote.module.scss'
import quipStyle from '../../Quip/Quip.module.scss'

interface Props {
  open: boolean
  ulid: string
  note?: QuipNoteOut
  onClose: () => void
  onSave: (notes: QuipNoteOut[]) => void
}

export default function QuipNoteModal(props: Props): React.JSX.Element {
  const { open, ulid, note, onClose, onSave } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>(note?.text ?? '')

  const isEmpty = !text.trim()
  const isOver = text.length > QUIP_TEXT_MAX
  const isSame = !!note && text.trim() === note.text

  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)

  const handleSubmit = async () => {
    if (loading || isEmpty || isOver || isSame) return
    handleLoading(true)
    const ret = note ? await putQuipNote(ulid, note.ulid, { text }) : await postQuipNote(ulid, { text })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, note ? FetchError.Put : FetchError.Post), true)
    onSave(ret.value.notes)
    if (!note) setText('')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={note ? t('quip.note.edit') : t('quip.note.title')}
      actions={[
        { name: note ? t('action.save') : t('quip.note.submit'), color: 'blue', loading, disabled: isEmpty || isOver || isSame, onClick: handleSubmit },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <VStack gap="2">
        <Textarea key={String(open)} label={t('quip.content')} name="content" placeholder={t('quip.note.placeholder')} value={text} className={quipStyle.content} onChange={handleText} />
        <span className={cx(style.count, isOver && style.over)}>
          {text.length} / {QUIP_TEXT_MAX}
        </span>
      </VStack>
    </Modal>
  )
}
