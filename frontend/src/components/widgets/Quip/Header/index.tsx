import { useTranslation } from 'react-i18next'
import IconArrow from 'components/parts/Icon/Arrow'
import Link from 'components/parts/Link'
import style from './QuipHeader.module.scss'

interface Props {
  title: string
  href: string
  onBack?: () => void
}

export default function QuipHeader(props: Props): React.JSX.Element {
  const { title, href, onBack } = props

  const { t } = useTranslation()

  return (
    <div className={style.header}>
      {onBack ? (
        <button type="button" aria-label={t('status.back')} className={style.back} onClick={onBack}>
          <IconArrow size="18" type="left" />
        </button>
      ) : (
        <Link href={href} className={style.back}>
          <IconArrow size="18" type="left" />
        </Link>
      )}
      <h1 className={style.title}>{title}</h1>
    </div>
  )
}
