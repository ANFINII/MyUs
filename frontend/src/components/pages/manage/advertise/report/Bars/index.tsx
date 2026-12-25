import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../../../analytics/graph/Graph.module.scss'
import AnalyticsNote from '../../../analytics/Note'
import AnalyticsSection from '../../../analytics/Section'

interface BarItem {
  label: string
  count: number
}

interface Props {
  title: string
  items: BarItem[]
}

export default function ReportBars(props: Props): React.JSX.Element {
  const { title, items } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const total = items.reduce((sum, item) => sum + item.count, 0)
  const max = items[0]?.count ?? 0

  return (
    <AnalyticsSection title={title}>
      {items.length === 0 && <AnalyticsNote>{t('manage.advertise.clickEmpty')}</AnalyticsNote>}
      <div className={style.sources}>
        {items.map((item) => (
          <div key={item.label} className={style.source}>
            <span>{item.label}</span>
            <div className={style.source_track}>
              <div className={cx(style.source_bar, style.source_home)} style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
            <span className={style.source_count}>
              {formatCount(item.count)}
              <span className={style.source_rate}>{Math.round((item.count / total) * 100)}%</span>
            </span>
          </div>
        ))}
      </div>
    </AnalyticsSection>
  )
}
