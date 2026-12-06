import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric } from 'utils/constants/enum'
import { useAnalytics } from 'components/hooks/useAnalytics'
import Chart from 'components/parts/Chart'
import AnalyticsSection from '../../Section'

interface Props {
  series: AnalyticsSeriesOut[]
  countedFrom: Date
}

export default function AnalyticsTrend(props: Props): React.JSX.Element {
  const { series, countedFrom } = props

  const { t } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()

  const view = series.find((s) => s.metric === AnalyticsMetric.View)
  const views = view?.counts ?? []
  const title = t('manage.table.view')

  return (
    <AnalyticsSection title={title}>
      <Chart
        label={title}
        values={views}
        previousValues={view?.previousCounts}
        labels={dateLabels(countedFrom, views.length, 1)}
        previousLabel={t('manage.analytics.previousPeriod')}
        formatValue={formatCount}
      />
    </AnalyticsSection>
  )
}
