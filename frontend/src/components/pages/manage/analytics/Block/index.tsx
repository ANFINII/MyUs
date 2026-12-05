import { useTranslation } from 'react-i18next'
import style from '../Analytics.module.scss'

interface Props {
  children: React.ReactNode
  onHide: () => void
}

export default function AnalyticsBlock(props: Props): React.JSX.Element {
  const { children, onHide } = props

  const { t } = useTranslation()

  return (
    <div className={style.block}>
      {children}
      <button type="button" className={style.block_hide} onClick={onHide}>
        {t('manage.analytics.hide')}
      </button>
    </div>
  )
}
