import { useTranslation } from 'react-i18next'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { useAnalytics } from 'components/hooks/useAnalytics'
import Tabs from 'components/parts/Tabs'
import style from '../../Analytics.module.scss'

interface Props {
  period?: AnalyticsPeriod
  children?: React.ReactNode
  onPeriod: (period: AnalyticsPeriod) => void
}

export default function AnalyticsSidePeriod(props: Props): React.JSX.Element {
  const { period, children, onPeriod } = props

  const { t } = useTranslation()
  const { periodItems } = useAnalytics()

  return (
    <div className={style.side_field}>
      <span className={style.side_label}>{t('manage.analytics.periodLabel')}</span>
      <Tabs items={periodItems} selected={period} type="pill" className={style.side_tabs} onSelect={onPeriod} />
      {children}
    </div>
  )
}
