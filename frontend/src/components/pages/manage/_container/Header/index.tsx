import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import style from './Header.module.scss'

interface Props {
  children?: React.ReactNode
}

export default function ManageHeader(props: Props): React.JSX.Element {
  const { children } = props

  const router = useRouter()
  const { t } = useTranslation()

  return (
    <div className={style.header}>
      {children}
      <Button name={t('manage.title')} color="blue" size="s" onClick={() => router.push('/manage')} />
    </div>
  )
}
