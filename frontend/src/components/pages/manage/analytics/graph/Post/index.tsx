import { useTranslation } from 'react-i18next'
import { AnalyticsPostOut, AnalyticsSeriesOut } from 'api/schema/analytics'
import { AnalyticsMetric } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useAnalytics } from 'components/hooks/useAnalytics'
import Chart from 'components/parts/Chart'
import style from '../Graph.module.scss'
import AnalyticsLegend from '../../Legend'
import AnalyticsLegendItem from '../../Legend/Item'
import AnalyticsNote from '../../Note'
import AnalyticsSection from '../../Section'

const COMPARE_DAYS = 3
const DAY_MS = 24 * 60 * 60 * 1000

interface Props {
  series: AnalyticsSeriesOut[]
  posts: AnalyticsPostOut[]
  countedFrom: Date
}

export default function AnalyticsPost(props: Props): React.JSX.Element {
  const { series, posts, countedFrom } = props

  const { t } = useTranslation()
  const { formatCount, dateLabels } = useAnalytics()

  const view = series.find((s) => s.metric === AnalyticsMetric.View)
  const views = view?.counts ?? []
  const previousViews = view?.previousCounts ?? []
  const all = [...previousViews, ...views]

  const startOfDay = (value: Date) => {
    const date = toDate(value)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  }

  const average = (from: number, to: number) => {
    const days = all.slice(Math.max(from, 0), to)
    return days.reduce((sum, value) => sum + value, 0) / (days.length || 1)
  }

  const items = posts
    .map((post) => {
      const index = Math.round((startOfDay(post.publishedAt) - startOfDay(countedFrom)) / DAY_MS)
      const start = previousViews.length + index
      return { post, index, before: average(start - COMPARE_DAYS, start), after: average(start, start + COMPARE_DAYS), isEnough: start + COMPARE_DAYS <= all.length }
    })
    .filter((item) => item.index >= 0 && item.index < views.length)

  const max = Math.max(1, ...items.flatMap((item) => [item.before, item.after]))
  const title = t('manage.analytics.post')

  return (
    <AnalyticsSection title={title}>
      <Chart
        label={title}
        values={views}
        previousValues={previousViews}
        labels={dateLabels(countedFrom, views.length, 1)}
        previousLabel={t('manage.analytics.previousPeriod')}
        markers={items.map((item) => ({ index: item.index, label: item.post.title }))}
        formatValue={formatCount}
      />
      <AnalyticsNote>{t('manage.analytics.postNote')}</AnalyticsNote>

      <div className={style.post_head}>
        <h3 className={style.post_title}>{t('manage.analytics.postEffect')}</h3>
        <AnalyticsLegend>
          <AnalyticsLegendItem>
            <span className={style.dot} />
            {t('manage.analytics.postBefore', { count: COMPARE_DAYS })}
          </AnalyticsLegendItem>
          <AnalyticsLegendItem>
            <span className={style.dot_active} />
            {t('manage.analytics.postAfter', { count: COMPARE_DAYS })}
          </AnalyticsLegendItem>
        </AnalyticsLegend>
      </div>
      {items
        .filter((item) => item.isEnough)
        .map((item) => (
          <div key={`${item.post.mediaType}-${item.post.ulid}`} className={style.post}>
            <span className={style.post_name}>{item.post.title}</span>
            <div className={style.post_track}>
              <span className={style.post_line} style={{ left: `${(Math.min(item.before, item.after) / max) * 100}%`, width: `${(Math.abs(item.after - item.before) / max) * 100}%` }} />
              <span className={style.dot} style={{ left: `${(item.before / max) * 100}%` }} />
              <span className={style.dot_active} style={{ left: `${(item.after / max) * 100}%` }} />
            </div>
            <span className={style.post_rate}>{item.before > 0 ? `${item.after >= item.before ? '+' : ''}${Math.round(((item.after - item.before) / item.before) * 100)}%` : '—'}</span>
          </div>
        ))}
    </AnalyticsSection>
  )
}
