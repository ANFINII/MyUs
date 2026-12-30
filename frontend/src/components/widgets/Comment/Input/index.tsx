import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './Input.module.scss'

interface Props {
  value?: string
  loading?: boolean
  placeholder?: string
  loginPlaceholder?: string
  submitName?: string
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onClick: () => void
  onCancel: () => void
}

export default function CommentInput(props: Props): React.JSX.Element {
  const { loading, value, placeholder, loginPlaceholder, submitName, onChange, onClick, onCancel } = props

  const { t } = useTranslation()
  const { user } = useUser()

  const handleSubmit = () => {
    if (loading || !value?.trim()) return
    onClick()
  }

  return (
    <form method="POST" action="" className={style.form}>
      <VStack gap="4">
        <HStack align="start" gap="4">
          <AvatarLink src={user.avatar} ulid={user.ulid} title={user.nickname} />
          {user.isActive ? (
            <TextareaLine name="text" value={value} placeholder={placeholder ?? t('comment.placeholder')} onChange={onChange} onSubmit={handleSubmit} />
          ) : (
            <TextareaLine name="text" placeholder={loginPlaceholder ?? t('comment.loginRequired')} disabled />
          )}
        </HStack>
        <HStack justify="end" gap="4">
          <Button name={t('action.cancel')} size="s" onClick={onCancel} />
          <Button name={submitName ?? t('comment.submit')} color="blue" size="s" disabled={!value?.trim()} loading={loading} onClick={onClick} />
        </HStack>
      </VStack>
    </form>
  )
}
