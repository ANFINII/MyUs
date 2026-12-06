import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric, AnalyticsPeriod } from 'utils/constants/enum'
import { sumEvery } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import BarChart from 'components/parts/BarChart'
import style from '../../Analytics.module.scss'

interface Props {
  series: AnalyticsSeriesOut[]
  countedFrom: Date
}

export default function AnalyticsSubscriber(props: Props): React.JSX.Element {
  const { series, countedFrom } = props

  const { t } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()

  const days = series[0]?.counts.length ?? 0
  const step = days > Number(AnalyticsPeriod.Month) ? 7 : 1
  const counts = (metric: AnalyticsMetric) => sumEvery(series.find((s) => s.metric === metric)?.counts ?? [], step)
  const subscribed = counts(AnalyticsMetric.Subscribe)
  const unsubscribed = counts(AnalyticsMetric.Unsubscribe)
  const title = t('manage.analytics.subscriber')

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{title}</h2>
      <BarChart
        label={title}
        type="diverge"
        labels={dateLabels(countedFrom, subscribed.length, step)}
        series={[
          { label: t('manage.analytics.subscribed'), values: subscribed },
          { label: t('manage.analytics.unsubscribed'), values: unsubscribed },
        ]}
        formatValue={formatCount}
      />
    </section>
  )
}
