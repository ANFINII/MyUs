import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'

interface Props {
  value: string
  name: string
  color: 'blue' | 'green'
  loading?: boolean
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit: () => void
  onCancel: () => void
}

export default function CommentForm(props: Props): React.JSX.Element {
  const { value, name, color, loading, onChange, onSubmit, onCancel } = props

  const { t } = useTranslation()

  const handleSubmit = () => {
    if (loading || value.trim() === '') return
    onSubmit()
  }

  return (
    <VStack gap="4" className="w_full">
      <TextareaLine name="text" value={value} placeholder={t('comment.placeholder')} autoFocus onChange={onChange} onSubmit={handleSubmit} />
      <HStack justify="end" gap="4">
        <Button name={t('action.cancel')} size="s" onClick={onCancel} />
        <Button name={name} color={color} size="s" disabled={value.trim() === ''} loading={loading} onClick={onSubmit} />
      </HStack>
    </VStack>
  )
}
