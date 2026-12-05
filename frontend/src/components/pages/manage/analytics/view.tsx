import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn, AnalyticsOut, AnalyticsWorkOut } from 'api/schema/analytics'
import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import IconCollapse from 'components/parts/Icon/Collapse'
import Link from 'components/parts/Link'
import Select from 'components/parts/Select'
import Tabs from 'components/parts/Tabs'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from './Ai'
import style from './Analytics.module.scss'
import AnalyticsBlock from './Block'
import AnalyticsFunnel from './Funnel'
import AnalyticsHighlight from './Highlight'
import AnalyticsLayer from './Layer'
import AnalyticsPost from './Post'
import AnalyticsRange from './Range'
import AnalyticsSale from './Sale'
import AnalyticsSourceTrend from './SourceTrend'
import AnalyticsSources from './Sources'
import AnalyticsSubscriber from './Subscriber'
import AnalyticsSummary from './Summary'
import AnalyticsViewer from './Viewer'
import AnalyticsWeekday from './Weekday'

const TAB_KEYS = ['overview', 'viewer', 'source', 'works', 'earning'] as const

type TabKey = (typeof TAB_KEYS)[number]

const TAB_COLORS: Record<TabKey, string> = {
  overview: 'main',
  viewer: 'viewer',
  source: 'reach',
  works: 'reaction',
  earning: 'watch',
}

const BLOCK_KEYS = ['highlight', 'ai', 'summary', 'sources', 'viewer', 'layer', 'funnel', 'sourceTrend', 'subscriber', 'post', 'weekday', 'works', 'sales'] as const

type BlockKey = (typeof BLOCK_KEYS)[number]

interface Props {
  params: AnalyticsIn
  isPlan: boolean
  data?: AnalyticsOut
}

export default function ManageAnalytics(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const [tab, setTab] = useState<TabKey>('overview')
  const [closeds, setCloseds] = useState<BlockKey[]>([])
  const { periodItems, formatCount, reachCards, countCards, watchCards, viewerCards, gainedLostCards, userpageCard, earningCard, earningEmptyCard } = useAnalytics()

  const isAllClosed = closeds.length === BLOCK_KEYS.length
  const isOpen = (key: BlockKey) => !closeds.includes(key)
  const handleToggle = (key: BlockKey) => () => setCloseds(isOpen(key) ? [...closeds, key] : closeds.filter((closed) => closed !== key))
  const handleToggleAll = () => setCloseds(isAllClosed ? [] : [...BLOCK_KEYS])

  const isRange = params.countedFrom !== undefined
  const handlePeriod = (period: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period, countedFrom: undefined, countedTo: undefined } })
  const handleRange = (countedFrom: string, countedTo: string) => router.push({ pathname: router.pathname, query: { ...router.query, countedFrom, countedTo } })
  const handleTab = (key: TabKey) => () => setTab(key)
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined } })
  }

  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]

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

  const tabKeys = TAB_KEYS
  const currentTab = tabKeys.includes(tab) ? tab : 'overview'
  const tabLabels: Record<TabKey, string> = {
    overview: t('manage.analytics.tabOverview'),
    viewer: t('manage.analytics.tabViewer'),
    source: t('manage.analytics.tabSource'),
    works: t('manage.analytics.tabWorks'),
    earning: t('manage.analytics.tabEarning'),
  }

  const works = data.works.map((work, i) => ({ ...work, rank: i + 1 }))
  const columns: Column<AnalyticsWorkOut & { rank: number }>[] = [
    { key: 'rank', header: t('manage.analytics.rank'), className: style.rank, cell: (w) => w.rank },
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: style.thumbnail, cell: (w) => w.image && <ExImage src={w.image} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      className: style.title,
      cell: (w) => (
        <Link href={`/manage/analytics/${mediaPathMap[w.mediaType]}/${w.ulid}?period=${params.period}`} className={style.title_link}>
          {w.title}
        </Link>
      ),
    },
    { key: 'type', header: t('manage.table.type'), className: style.type, cell: (w) => w.mediaType },
    { key: 'periodView', header: t('manage.analytics.periodView'), align: 'right', className: style.count, cellClass: style.number, cell: (w) => formatCount(w.periodViewCount) },
    { key: 'view', header: t('manage.table.view'), align: 'right', className: style.count, cellClass: style.number, cell: (w) => formatCount(w.viewCount) },
  ]

  return (
    <Main title="Analytics" type="table" isFooter={false}>
      <div className={style.layout}>
        <aside className={style.side}>
          <div className={style.side_field}>
            <span className={style.side_label}>{t('manage.analytics.periodLabel')}</span>
            <Tabs items={periodItems} selected={isRange ? undefined : params.period} type="pill" className={style.side_tabs} onSelect={handlePeriod} />
            <AnalyticsRange params={params} onApply={handleRange} />
          </div>
          <label className={style.side_field}>
            <span className={style.side_label}>{t('manage.analytics.media')}</span>
            <Select value={params.mediaType ?? ''} options={mediaTypeOptions} className={style.side_select} onChange={handleMediaType} />
          </label>
          <div className={style.side_line} />
          <nav className={style.toc}>
            <span className={style.side_label}>{t('manage.analytics.kind')}</span>
            {tabKeys.map((key) => (
              <button key={key} type="button" className={cx(style.toc_link, key === currentTab && style.toc_on)} onClick={handleTab(key)}>
                <span className={cx(style.toc_dot, style[`toc_dot_${TAB_COLORS[key]}`])} />
                {tabLabels[key]}
              </button>
            ))}
          </nav>
          <div className={style.side_line} />
          <Button
            name={t(isAllClosed ? 'manage.analytics.openAll' : 'manage.analytics.closeAll')}
            icon={<IconCollapse size="16" />}
            className={style.side_button}
            onClick={handleToggleAll}
          />
        </aside>

        <div className={style.analytics}>
          {currentTab === 'overview' && (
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
          {currentTab === 'viewer' && (
            <>
              <AnalyticsBlock isOpen={isOpen('viewer')} onToggle={handleToggle('viewer')}>
                <AnalyticsViewer series={data.series} countedFrom={data.countedFrom} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('layer')} onToggle={handleToggle('layer')}>
                <AnalyticsLayer layer={data.viewerLayer} previousLayer={data.previousViewerLayer} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('subscriber')} onToggle={handleToggle('subscriber')}>
                <AnalyticsSubscriber series={data.series} countedFrom={data.countedFrom} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('weekday')} onToggle={handleToggle('weekday')}>
                <AnalyticsWeekday series={data.series} countedFrom={data.countedFrom} />
              </AnalyticsBlock>
            </>
          )}
          {currentTab === 'source' && (
            <>
              <AnalyticsBlock isOpen={isOpen('sources')} onToggle={handleToggle('sources')}>
                <AnalyticsSources sources={data.sources} />
              </AnalyticsBlock>

              <AnalyticsBlock isOpen={isOpen('sourceTrend')} onToggle={handleToggle('sourceTrend')}>
                <AnalyticsSourceTrend sources={data.sources} countedFrom={data.countedFrom} />
              </AnalyticsBlock>
            </>
          )}
          {currentTab === 'works' && (
            <>
              <AnalyticsBlock isOpen={isOpen('works')} onToggle={handleToggle('works')}>
                <section className={style.section}>
                  <div className={style.section_head}>
                    <h2 className={style.section_title}>{t('manage.analytics.works')}</h2>
                    <Link href="/manage/analytics/compare" className={style.title_link}>
                      {t('manage.analytics.compareLink')}
                    </Link>
                  </div>
                  <DataTable datas={works} columns={columns} rowKey={(w) => `${w.mediaType}-${w.ulid}`} />
                </section>
              </AnalyticsBlock>

              {data.posts.length > 0 && (
                <AnalyticsBlock isOpen={isOpen('post')} onToggle={handleToggle('post')}>
                  <AnalyticsPost series={data.series} posts={data.posts} countedFrom={data.countedFrom} />
                </AnalyticsBlock>
              )}
            </>
          )}
          {currentTab === 'earning' && (
            <>
              {data.sales.length > 0 ? (
                <AnalyticsBlock isOpen={isOpen('sales')} onToggle={handleToggle('sales')}>
                  <AnalyticsSale sales={data.sales} period={params.period} />
                </AnalyticsBlock>
              ) : (
                <section className={style.section}>
                  <h2 className={style.section_title}>{t('manage.analytics.sales')}</h2>
                  <p className={style.note}>{t(data.earning ? 'manage.analytics.saleEmpty' : 'manage.analytics.earningEmpty')}</p>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </Main>
  )
}
