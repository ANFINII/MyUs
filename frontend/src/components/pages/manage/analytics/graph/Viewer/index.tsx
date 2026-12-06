import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric, AnalyticsPeriod } from 'utils/constants/enum'
import { sumEvery } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import BarChart from 'components/parts/BarChart'
import AnalyticsSection from '../../Section'

interface Props {
  series: AnalyticsSeriesOut[]
  countedFrom: Date
}

export default function AnalyticsViewer(props: Props): React.JSX.Element {
  const { series, countedFrom } = props

  const { t } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()

  const days = series[0]?.counts.length ?? 0
  const step = days >= Number(AnalyticsPeriod.Month) ? 7 : 1
  const counts = (metric: AnalyticsMetric) => sumEvery(series.find((s) => s.metric === metric)?.counts ?? [], step)
  const newViewers = counts(AnalyticsMetric.NewViewer)
  const returningViewers = counts(AnalyticsMetric.ReturningViewer)
  const previousCounts = (metric: AnalyticsMetric) => sumEvery(series.find((s) => s.metric === metric)?.previousCounts ?? [], step)
  const previousReturning = previousCounts(AnalyticsMetric.ReturningViewer)
  const previousTotals = previousCounts(AnalyticsMetric.NewViewer).map((value, i) => value + (previousReturning[i] ?? 0))
  const title = t('manage.analytics.viewer')

  return (
    <AnalyticsSection title={title}>
      <BarChart
        label={title}
        type="stack"
        labels={dateLabels(countedFrom, newViewers.length, step)}
        series={[
          { label: t('manage.analytics.newViewer'), values: newViewers },
          { label: t('manage.analytics.returningViewer'), values: returningViewers },
        ]}
        previous={previousTotals}
        previousLabel={t('manage.analytics.previousPeriod')}
        formatValue={formatCount}
      />
    </AnalyticsSection>
  )
}
