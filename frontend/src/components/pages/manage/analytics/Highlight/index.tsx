import { useTranslation } from 'react-i18next'
import { AnalyticsSeriesOut, AnalyticsSourceOut, AnalyticsWorkOut } from 'api/schema/analytics'
import { AnalyticsMetric } from 'utils/constants/enum'
import { useAnalytics } from 'components/hooks/useAnalytics'
import style from '../Analytics.module.scss'

interface Props {
  series: AnalyticsSeriesOut[]
  sources: AnalyticsSourceOut[]
  works: AnalyticsWorkOut[]
}

export default function AnalyticsHighlight(props: Props): React.JSX.Element {
  const { series, sources, works } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
  const view = series.find((s) => s.metric === AnalyticsMetric.View)
  const viewTotal = sum(view?.counts ?? [])
  const previousViewTotal = sum(view?.previousCounts ?? [])
  const viewRate = previousViewTotal > 0 ? Math.round(((viewTotal - previousViewTotal) / previousViewTotal) * 100) : 0
  const subscribeTotal = sum(series.find((s) => s.metric === AnalyticsMetric.Subscribe)?.counts ?? []) - sum(series.find((s) => s.metric === AnalyticsMetric.Unsubscribe)?.counts ?? [])
  const sourceTotal = sum(sources.map((s) => s.count))
  const topWork = works[0]
  const topSource = sources[0]

  const viewText = () => {
    if (previousViewTotal === 0 || viewRate === 0) return t('manage.analytics.highlightView', { count: formatCount(viewTotal) })
    return t(viewRate > 0 ? 'manage.analytics.highlightViewUp' : 'manage.analytics.highlightViewDown', { count: formatCount(viewTotal), rate: Math.abs(viewRate) })
  }
  const lines = [
    viewTotal > 0 ? viewText() : '',
    topWork ? t('manage.analytics.highlightWork', { title: topWork.title, count: formatCount(topWork.periodViewCount) }) : '',
    subscribeTotal !== 0 ? t(subscribeTotal > 0 ? 'manage.analytics.highlightSubscribeUp' : 'manage.analytics.highlightSubscribeDown', { count: formatCount(Math.abs(subscribeTotal)) }) : '',
    topSource && sourceTotal > 0 ? t('manage.analytics.highlightSource', { source: t(`manage.analytics.source.${topSource.source}`), rate: Math.round((topSource.count / sourceTotal) * 100) }) : '',
  ].filter((line) => line !== '')

  if (lines.length === 0) return <></>

  return (
    <section className={style.section}>
      <h2 className={style.section_title}>{t('manage.analytics.highlight')}</h2>
      <ul className={style.highlight}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  )
}
