import { useTranslation } from 'react-i18next'
import IconAlert from 'components/parts/Icon/Alert'
import Link from 'components/parts/Link'
import style from './PlanHint.module.scss'

interface Props {
  text: string
  href?: string
  linkText?: string
}

export default function PlanHint(props: Props): React.JSX.Element {
  const { text, href = '/setting/payment', linkText } = props

  const { t } = useTranslation()

  return (
    <div className={style.hint}>
      <IconAlert size="14" type="info" className={style.hint_icon} />
      <span>{text}</span>
      <Link href={href} className={style.hint_link}>
        {linkText ?? t('manage.form.saleSetting')}
      </Link>
    </div>
  )
}
