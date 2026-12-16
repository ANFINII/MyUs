import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CommentSort } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useUser } from 'components/hooks/useUser'
import AvatarLink from 'components/parts/Avatar/Link'
import Button from 'components/parts/Button'
import Select from 'components/parts/Input/Select'
import TextareaLine from 'components/parts/Input/Textarea/Line'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './Input.module.scss'

interface Props {
  count: number
  sort: CommentSort
  loading?: boolean
  value?: string
  onChange?: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onClick?: () => void
  onSort: (e: ChangeEvent<HTMLSelectElement>) => void
}

export default function CommentInput(props: Props): React.JSX.Element {
  const { count, sort, loading, value, onChange, onClick, onSort } = props

  const { t } = useTranslation()
  const { user } = useUser()

  const sortOptions = Object.values(CommentSort).map((value) => ({ label: t(`commentSort.${value}`), value }))

  const handleSubmit = () => {
    if (loading || !value?.trim()) return
    onClick?.()
  }

  return (
    <>
      <div className={style.head}>
        <h3>
          {t('comment.title')}
          <span>{t('comment.count', { count })}</span>
        </h3>
        <Select size="s" value={sort} aria-label={t('comment.sort')} options={sortOptions} onChange={onSort} />
      </div>
      <form method="POST" action="" className={style.form}>
        <VStack gap="4">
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
    </>
  )
}
