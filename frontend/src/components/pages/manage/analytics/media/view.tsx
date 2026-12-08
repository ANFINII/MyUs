import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsTocItem } from 'types/internal/analytics'
import { AnalyticsMediaOut } from 'api/schema/analytics'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from '../Ai'
import AnalyticsMediaInfo from '../MediaInfo'
import AnalyticsSidePeriod from '../Side/Period'
import AnalyticsSideToc from '../Side/Toc'
import AnalyticsSummary from '../Summary'
import AnalyticsRetention from '../graph/Retention'
import AnalyticsSources from '../graph/Sources'
import AnalyticsTrend from '../graph/Trend'
import style from '../Analytics.module.scss'

type TocKey = 'overview' | 'trend' | 'retention' | 'source'

interface Props {
  period: AnalyticsPeriod
  isPlan: boolean
  data?: AnalyticsMediaOut
}

export default function ManageAnalyticsMedia(props: Props): React.JSX.Element {
  const { period, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { formatCount, reachCards, countCards, watchCards } = useAnalytics()
  const [tocKey, setTocKey] = useState<TocKey>('overview')

  const handleBack = () => router.push(`/manage/analytics?period=${period}`)
  const handlePeriod = (value: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period: value } })
  const handleToc = (key: TocKey) => {
    setTocKey(key)
    document.getElementById(`analytics-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const button = <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false} button={button}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const totals: Record<string, number> = { view: data.viewCount, like: data.likeCount }
  const [viewCard, ...reactionCards] = countCards(data.series).map((card) => {
    const total = totals[card.key]
    return total === undefined ? card : { ...card, sub: t('manage.analytics.total', { count: formatCount(total) }) }
  })
  const isWatch = WATCH_MEDIA_TYPES.includes(data.mediaType)
  const cards = [...reachCards(data.series, data.sources), viewCard!, ...(isWatch ? watchCards(data.series) : []), ...reactionCards]

  const tocItems: AnalyticsTocItem<TocKey>[] = [
    { key: 'overview', label: t('manage.analytics.tabOverview'), color: 'main' },
    { key: 'trend', label: t('manage.table.view'), color: 'reach' },
    ...(isWatch ? [{ key: 'retention' as const, label: t('manage.analytics.retention'), color: 'watch' as const }] : []),
    { key: 'source', label: t('manage.analytics.tabSource'), color: 'reaction' },
  ]

  return (
    <Main title="Analytics" type="table" isFooter={false} button={button}>
      <div className={style.layout}>
        <aside className={style.side}>
          <AnalyticsSidePeriod period={period} onPeriod={handlePeriod} />
          <div className={style.side_line} />
          <AnalyticsSideToc items={tocItems} selected={tocKey} onSelect={handleToc} />
        </aside>

        <div className={style.analytics}>
          <AnalyticsMediaInfo data={data} />

          <div id="analytics-overview" className={style.analytics}>
            <AnalyticsAi key={`${period}-${data.ulid}`} target={{ type: 'media', params: { period, mediaType: data.mediaType }, ulid: data.ulid }} />
            <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} />
          </div>

          <div id="analytics-trend">
            <AnalyticsTrend series={data.series} countedFrom={data.countedFrom} />
          </div>

          {isWatch && (
            <div id="analytics-retention">
              <AnalyticsRetention retention={data.retention} averageRetention={data.averageRetention} />
            </div>
          )}

          <div id="analytics-source">
            <AnalyticsSources sources={data.sources} />
          </div>
        </div>
      </div>
    </Main>
  )
}
