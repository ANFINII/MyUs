import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ButtonClose from 'components/parts/Button/Close'
import Input from 'components/parts/Input'
import ToggleCard from 'components/parts/Input/ToggleCard'
import Modal from 'components/parts/Modal'
import style from './PollCreate.module.scss'

const POLL_OPTION_MIN = 2
const POLL_OPTION_MAX = 10

interface Props {
  open: boolean
  onClose: () => void
  onCreate: (question: string, options: string[], isMultiple: boolean) => void
}

export default function PollCreateModal(props: Props): React.JSX.Element {
  const { open, onClose, onCreate } = props

  const { t } = useTranslation()
  const [isMultiple, setIsMultiple] = useState<boolean>(false)
  const [question, setQuestion] = useState<string>('')
  const [options, setOptions] = useState<string[]>(Array(POLL_OPTION_MIN).fill(''))

  const filledOptions = options.map((o) => o.trim()).filter((o) => o.length > 0)
  const isCreateDisabled = question.trim() === '' || filledOptions.length < POLL_OPTION_MIN

  const handleReset = () => {
    setIsMultiple(false)
    setQuestion('')
    setOptions(Array(POLL_OPTION_MIN).fill(''))
  }

  const handleClose = () => {
    handleReset()
    onClose()
  }

  const handleCreate = () => {
    onCreate(question.trim(), filledOptions, isMultiple)
    handleReset()
  }

  const handleQuestion = (e: ChangeEvent<HTMLInputElement>) => setQuestion(e.target.value)
  const handleOption = (index: number) => (e: ChangeEvent<HTMLInputElement>) => setOptions(options.map((o, i) => (i === index ? e.target.value : o)))
  const handleOptionAdd = () => setOptions([...options, ''])
  const handleOptionRemove = (index: number) => () => setOptions(options.filter((_, i) => i !== index))
  const handleMultiple = () => setIsMultiple(!isMultiple)

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('message.poll.create')}
      size="s"
      actions={[
        { name: t('action.create'), color: 'blue', disabled: isCreateDisabled, onClick: handleCreate },
        { name: t('action.cancel'), color: 'white', onClick: handleClose },
      ]}
    >
      <div className={style.form}>
        <Input label={t('message.poll.question')} value={question} maxLength={255} onChange={handleQuestion} />
        {options.map((o, i) => (
          <div key={i} className={style.option}>
            <Input label={t('message.poll.option', { no: i + 1 })} value={o} maxLength={100} className={style.option_input} onChange={handleOption(i)} />
            {options.length > POLL_OPTION_MIN && <ButtonClose title={t('action.delete')} size="s" onClick={handleOptionRemove(i)} />}
          </div>
        ))}
        {options.length < POLL_OPTION_MAX && (
          <button type="button" className={style.add} onClick={handleOptionAdd}>
            {t('message.poll.addOption')}
          </button>
        )}
        <ToggleCard label={t('message.poll.isMultiple')} isActive={isMultiple} onClick={handleMultiple} />
      </div>
    </Modal>
  )
}
