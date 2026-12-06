import { useTranslation } from 'react-i18next'
import { AnalyticsSourceOut } from 'api/schema/analytics'
import { sumEvery } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import AreaChart from 'components/parts/AreaChart'
import style from '../../Analytics.module.scss'

const SOURCE_COUNT = 4

interface Props {
  sources: AnalyticsSourceOut[]
  countedFrom: Date
}

export default function AnalyticsSourceTrend(props: Props): React.JSX.Element {
  const { sources, countedFrom } = props

  const { t } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()

  const length = sources[0]?.counts.length ?? 0
  const step = length > 90 ? 7 : 1
  const rest = sources.slice(SOURCE_COUNT)
  const series = [
    ...sources.slice(0, SOURCE_COUNT).map((s) => ({ label: t(`manage.analytics.source.${s.source}`), values: sumEvery(s.counts, step) })),
    ...(rest.length > 0 ? [{ label: t('manage.analytics.sourceRest'), values: sumEvery(Array.from({ length }, (_, i) => rest.reduce((sum, s) => sum + (s.counts[i] ?? 0), 0)), step) }] : []),
  ]
  const title = t('manage.analytics.sourceTrend')

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{title}</h2>
      <AreaChart label={title} labels={dateLabels(countedFrom, series[0]?.values.length ?? 0, step)} series={series} formatValue={formatCount} />
    </section>
  )
}
