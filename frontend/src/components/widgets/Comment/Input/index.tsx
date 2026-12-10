import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './Input.module.scss'

interface Props {
  count: number
  loading?: boolean
  value?: string
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onClick?: () => void
}

export default function CommentInput(props: Props): React.JSX.Element {
  const { count, loading, value, onChange, onClick } = props

  const { t } = useTranslation()
  const { user } = useUser()

  const handleSubmit = () => {
    if (loading || !value?.trim()) return
    onClick?.()
  }

  return (
    <form method="POST" action="" className={style.form}>
      <VStack gap="4">
        <p>
          {t('comment.total')}
          <span className="ml_4">{count}</span>
        </p>
        <HStack gap="4" align="start">
          <AvatarLink src={user.avatar} ulid={user.ulid} title={user.nickname} />
          {user.isActive ? (
            <TextareaLine name="text" placeholder={t('comment.placeholder')} value={value} onChange={onChange} onSubmit={handleSubmit} />
          ) : (
            <TextareaLine name="text" placeholder={t('comment.loginRequired')} disabled />
          )}
        </HStack>
        <HStack justify="end" className={cx(style.actions, !!value?.trim() && style.show)}>
          <Button color="blue" size="s" name={t('comment.submit')} disabled={!value?.trim()} loading={loading} onClick={onClick} />
        </HStack>
      </VStack>
    </form>
  )
}
