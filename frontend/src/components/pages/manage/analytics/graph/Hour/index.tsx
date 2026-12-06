import { useTranslation } from 'react-i18next'
import { useAnalytics } from 'components/hooks/useAnalytics'
import BarChart from 'components/parts/BarChart'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

interface Props {
  viewHours: number[]
}

export default function AnalyticsHour(props: Props): React.JSX.Element {
  const { viewHours } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const labels = viewHours.map((_, i) => t('manage.analytics.hourLabel', { hour: i }))
  const max = Math.max(...viewHours)
  const best = viewHours.indexOf(max)
  const title = t('manage.analytics.hour')
  const head = max > 0 ? <AnalyticsNote>{t('manage.analytics.hourBest', { hour: best })}</AnalyticsNote> : undefined

  return (
    <AnalyticsSection title={title} head={head}>
      <BarChart label={title} type="bar" labels={labels} series={[{ label: title, values: viewHours }]} activeIndex={max > 0 ? best : undefined} formatValue={formatCount} />
    </AnalyticsSection>
  )
}
