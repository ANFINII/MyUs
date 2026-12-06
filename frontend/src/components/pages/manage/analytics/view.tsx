import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn, AnalyticsOut } from 'api/schema/analytics'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import Main from 'components/layout/Main'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from './Ai'
import AnalyticsBlock from './Block'
import AnalyticsHighlight from './Highlight'
import AnalyticsSale from './Sale'
import AnalyticsSide, { TabKey } from './Side'
import AnalyticsSummary from './Summary'
import AnalyticsWorks from './Works'
import AnalyticsFunnel from './graph/Funnel'
import AnalyticsHour from './graph/Hour'
import AnalyticsLayer from './graph/Layer'
import AnalyticsPost from './graph/Post'
import AnalyticsSourceTrend from './graph/SourceTrend'
import AnalyticsSources from './graph/Sources'
import AnalyticsSubscriber from './graph/Subscriber'
import AnalyticsViewer from './graph/Viewer'
import AnalyticsWeekday from './graph/Weekday'
import style from './Analytics.module.scss'

const BLOCK_KEYS = ['highlight', 'ai', 'summary', 'sources', 'viewer', 'layer', 'funnel', 'sourceTrend', 'subscriber', 'post', 'weekday', 'hour', 'works', 'sales'] as const

type BlockKey = (typeof BLOCK_KEYS)[number]

interface Props {
  params: AnalyticsIn
  isPlan: boolean
  data?: AnalyticsOut
}

export default function ManageAnalytics(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const { t } = useTranslation()
  const [tab, setTab] = useState<TabKey>('overview')
  const [closeds, setCloseds] = useState<BlockKey[]>([])
  const { reachCards, countCards, watchCards, viewerCards, gainedLostCards, userpageCard, earningCard, earningEmptyCard } = useAnalytics()

  const isAllClosed = closeds.length === BLOCK_KEYS.length
  const isOpen = (key: BlockKey) => !closeds.includes(key)
  const handleToggle = (key: BlockKey) => () => setCloseds(isOpen(key) ? [...closeds, key] : closeds.filter((closed) => closed !== key))
  const handleToggleAll = () => setCloseds(isAllClosed ? [] : [...BLOCK_KEYS])

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const [viewCard, ...reactionCards] = countCards(data.series)
  const isWatch = params.mediaType === undefined || WATCH_MEDIA_TYPES.includes(params.mediaType)
  const cards = [
    ...reachCards(data.series, data.sources),
    viewCard!,
    ...(isWatch ? watchCards(data.series) : []),
    ...viewerCards(data.series),
    ...reactionCards,
    ...gainedLostCards(data.series),
    userpageCard(data.userpage),
    data.earning ? earningCard(data.earning) : earningEmptyCard(),
  ]

  return (
    <Main title="Analytics" type="table" isFooter={false}>
      <div className={style.layout}>
        <AnalyticsSide params={params} tab={tab} isAllClosed={isAllClosed} onTab={setTab} onToggleAll={handleToggleAll} />

        <div className={style.analytics}>
          {tab === 'overview' && (
            <>
              <AnalyticsBlock isOpen={isOpen('highlight')} onToggle={handleToggle('highlight')}>
                <AnalyticsHighlight series={data.series} sources={data.sources} works={data.works} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('ai')} onToggle={handleToggle('ai')}>
                <AnalyticsAi key={`${params.period}-${params.mediaType}`} target={{ type: 'all', params }} />
              </AnalyticsBlock>

              <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} isOpen={isOpen('summary')} onToggle={handleToggle('summary')} />

              <AnalyticsBlock isOpen={isOpen('funnel')} onToggle={handleToggle('funnel')}>
                <AnalyticsFunnel series={data.series} />
              </AnalyticsBlock>
            </>
          )}
          {tab === 'viewer' && (
            <>
              <AnalyticsBlock isOpen={isOpen('viewer')} onToggle={handleToggle('viewer')}>
                <AnalyticsViewer series={data.series} countedFrom={data.countedFrom} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('subscriber')} onToggle={handleToggle('subscriber')}>
                <AnalyticsSubscriber series={data.series} countedFrom={data.countedFrom} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('layer')} onToggle={handleToggle('layer')}>
                <AnalyticsLayer layer={data.viewerLayer} previousLayer={data.previousViewerLayer} />
              </AnalyticsBlock>

              <div className={style.columns}>
                <AnalyticsBlock isOpen={isOpen('weekday')} onToggle={handleToggle('weekday')}>
                  <AnalyticsWeekday series={data.series} countedFrom={data.countedFrom} />
                </AnalyticsBlock>
                <AnalyticsBlock isOpen={isOpen('hour')} onToggle={handleToggle('hour')}>
                  <AnalyticsHour viewHours={data.viewHours} />
                </AnalyticsBlock>
              </div>
            </>
          )}
          {tab === 'source' && (
            <>
              <AnalyticsBlock isOpen={isOpen('sources')} onToggle={handleToggle('sources')}>
                <AnalyticsSources sources={data.sources} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('sourceTrend')} onToggle={handleToggle('sourceTrend')}>
                <AnalyticsSourceTrend sources={data.sources} countedFrom={data.countedFrom} />
              </AnalyticsBlock>
            </>
          )}
          {tab === 'works' && (
            <>
              <AnalyticsBlock isOpen={isOpen('works')} onToggle={handleToggle('works')}>
                <AnalyticsWorks works={data.works} period={params.period} />
              </AnalyticsBlock>

              {data.posts.length > 0 && (
                <AnalyticsBlock isOpen={isOpen('post')} onToggle={handleToggle('post')}>
                  <AnalyticsPost series={data.series} posts={data.posts} countedFrom={data.countedFrom} />
                </AnalyticsBlock>
              )}
            </>
          )}
          {tab === 'earning' && (
            <>
              <AnalyticsBlock isOpen={isOpen('sales')} onToggle={handleToggle('sales')}>
                <AnalyticsSale sales={data.sales} period={params.period} isEarning={!!data.earning} />
              </AnalyticsBlock>
            </>
          )}
        </div>
      </div>
    </Main>
  )
}
