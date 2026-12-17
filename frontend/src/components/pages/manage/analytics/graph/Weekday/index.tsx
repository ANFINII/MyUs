import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useAnalytics } from 'components/hooks/useAnalytics'
import BarChart from 'components/parts/BarChart'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 0]
const MONDAY = new Date(2024, 0, 1)

interface Props {
  series: AnalyticsSeriesOut[]
  countedFrom: Date
}

export default function AnalyticsWeekday(props: Props): React.JSX.Element {
  const { series, countedFrom } = props

  const { t, i18n } = useTranslation()
  const { formatCount } = useAnalytics()

  const views = series.find((s) => s.metric === AnalyticsMetric.View)?.counts ?? []
  const totals = WEEK_DAYS.map(() => ({ sum: 0, days: 0 }))
  views.forEach((value, i) => {
    const date = toDate(countedFrom)
    date.setDate(date.getDate() + i)
    const total = totals[WEEK_DAYS.indexOf(date.getDay())]
    if (total) {
      total.sum += value
      total.days += 1
    }
  })

  const labels = WEEK_DAYS.map((_, i) => {
    const date = toDate(MONDAY)
    date.setDate(date.getDate() + i)
    return date.toLocaleDateString(i18n.language, { weekday: 'short' })
  })

  const averages = totals.map((total) => Math.round(total.sum / (total.days || 1)))
  const best = averages.indexOf(Math.max(...averages))
  const title = t('manage.analytics.weekday')

  return (
    <AnalyticsSection title={title} head={<AnalyticsNote>{t('manage.analytics.weekdayBest', { day: labels[best] })}</AnalyticsNote>}>
      <BarChart label={title} type="bar" labels={labels} series={[{ label: title, values: averages }]} activeIndex={best} isValue formatValue={formatCount} />
    </AnalyticsSection>
  )
}
