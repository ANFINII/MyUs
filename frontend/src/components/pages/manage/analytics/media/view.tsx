import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsTocItem } from 'types/internal/analytics'
import { AnalyticsMediaOut } from 'api/schema/analytics'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useFold } from 'components/hooks/useFold'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from '../Ai'
import AnalyticsBlock from '../Block'
import AnalyticsMediaInfo from '../MediaInfo'
import AnalyticsSideFold from '../Side/Fold'
import AnalyticsSidePeriod from '../Side/Period'
import AnalyticsSideToc from '../Side/Toc'
import AnalyticsSummary from '../Summary'
import AnalyticsRetention from '../graph/Retention'
import AnalyticsSources from '../graph/Sources'
import AnalyticsTrend from '../graph/Trend'
import style from '../Analytics.module.scss'

const BLOCK_KEYS = ['ai', 'summary', 'trend', 'retention', 'sources'] as const

type TocKey = 'overview' | 'trend' | 'retention' | 'source'

interface Props {
  period: AnalyticsPeriod
  isPlan: boolean
  data?: AnalyticsMediaOut
}

export default function ManageAnalyticsMedia(props: Props): React.JSX.Element {
  const { period, isPlan, data } = props

  const isWatch = !!data && WATCH_MEDIA_TYPES.includes(data.mediaType)
  const blockKeys = BLOCK_KEYS.filter((key) => key !== 'retention' || isWatch)

  const router = useRouter()
  const { t } = useTranslation()
  const { formatCount, reachCards, countCards, watchCards } = useAnalytics()
  const { isAllClosed, isOpen, handleToggle, handleToggleAll } = useFold(blockKeys)
  const [tocKey, setTocKey] = useState<TocKey>('overview')

  const handleBack = () => router.push(`/manage/analytics?period=${period}`)
  const handlePeriod = (value: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period: value } })

  const handleToc = (key: TocKey) => {
    setTocKey(key)
    document.getElementById(`analytics-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false} button={<Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const totals: Record<string, number> = { view: data.viewCount, like: data.likeCount }

  const [viewCard, ...reactionCards] = countCards(data.series).map((card) => {
    const total = totals[card.key]
    return total === undefined ? card : { ...card, sub: t('manage.analytics.total', { count: formatCount(total) }) }
  })

  const cards = [...reachCards(data.series, data.sources), viewCard!, ...(isWatch ? watchCards(data.series) : []), ...reactionCards]

  const tocItems: AnalyticsTocItem<TocKey>[] = [
    { key: 'overview', label: t('manage.analytics.tabOverview'), color: 'main' },
    { key: 'trend', label: t('manage.table.view'), color: 'reach' },
    ...(isWatch ? [{ key: 'retention' as const, label: t('manage.analytics.retention'), color: 'watch' as const }] : []),
    { key: 'source', label: t('manage.analytics.tabSource'), color: 'reaction' },
  ]

  return (
    <Main title="Analytics" type="table" isFooter={false} button={<Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />}>
      <div className={style.layout}>
        <aside className={style.side}>
          <AnalyticsSidePeriod period={period} onPeriod={handlePeriod} />
          <div className={style.side_line} />
          <AnalyticsSideToc items={tocItems} selected={tocKey} onSelect={handleToc} />
          <div className={style.side_line} />
          <AnalyticsSideFold isAllClosed={isAllClosed} onToggleAll={handleToggleAll} />
        </aside>

        <div className={style.analytics}>
          <AnalyticsMediaInfo data={data} />

          <div id="analytics-overview" className={style.analytics}>
            <AnalyticsBlock isOpen={isOpen('ai')} onToggle={handleToggle('ai')}>
              <AnalyticsAi key={`${period}-${data.ulid}`} target={{ type: 'media', params: { period, mediaType: data.mediaType }, ulid: data.ulid }} />
            </AnalyticsBlock>
            <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} isOpen={isOpen('summary')} onToggle={handleToggle('summary')} />
          </div>

          <div id="analytics-trend">
            <AnalyticsBlock isOpen={isOpen('trend')} onToggle={handleToggle('trend')}>
              <AnalyticsTrend series={data.series} countedFrom={data.countedFrom} />
            </AnalyticsBlock>
          </div>

          {isWatch && (
            <div id="analytics-retention">
              <AnalyticsBlock isOpen={isOpen('retention')} onToggle={handleToggle('retention')}>
                <AnalyticsRetention retention={data.retention} averageRetention={data.averageRetention} />
              </AnalyticsBlock>
            </div>
          )}

          <div id="analytics-source">
            <AnalyticsBlock isOpen={isOpen('sources')} onToggle={handleToggle('sources')}>
              <AnalyticsSources sources={data.sources} />
            </AnalyticsBlock>
          </div>
        </div>
      </div>
    </Main>
  )
}
