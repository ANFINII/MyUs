import { useTranslation } from 'react-i18next'
import IconInfo from 'components/parts/Icon/Info'
import Link from 'components/parts/Link'
import style from './PlanHint.module.scss'

interface Props {
  text: string
}

export default function PlanHint(props: Props): React.JSX.Element {
  const { text } = props

  const { t } = useTranslation()

  return (
    <div className={style.hint}>
      <IconInfo size="14" className={style.hint_icon} />
      <span>{text}</span>
      <Link href="/setting/payment" className={style.hint_link}>
        {t('manage.form.saleSetting')}
      </Link>
    </div>
  )
}
