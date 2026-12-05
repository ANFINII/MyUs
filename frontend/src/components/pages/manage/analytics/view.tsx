import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn, AnalyticsOut, AnalyticsWorkOut } from 'api/schema/analytics'
import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import Select from 'components/parts/Select'
import Tabs from 'components/parts/Tabs'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from './Ai'
import style from './Analytics.module.scss'
import AnalyticsFunnel from './Funnel'
import AnalyticsHighlight from './Highlight'
import AnalyticsLayer from './Layer'
import AnalyticsPost from './Post'
import AnalyticsSale from './Sale'
import AnalyticsSourceTrend from './SourceTrend'
import AnalyticsSources from './Sources'
import AnalyticsSubscriber from './Subscriber'
import AnalyticsSummary from './Summary'
import AnalyticsViewer from './Viewer'
import AnalyticsWeekday from './Weekday'

interface Props {
  params: AnalyticsIn
  isPlan: boolean
  data?: AnalyticsOut
}

export default function ManageAnalytics(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { periodItems, formatCount, reachCards, countCards, watchCards, viewerCards, gainedLostCards, userpageCard, earningCard } = useAnalytics()

  const handlePeriod = (period: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period } })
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
    ...(data.earning ? [earningCard(data.earning)] : []),
  ]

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
      <div className={style.analytics}>
        <div className={style.filter}>
          <label className={style.media_filter}>
            {t('manage.analytics.media')}
            <Select value={params.mediaType ?? ''} options={mediaTypeOptions} className={style.media_select} onChange={handleMediaType} />
          </label>
          <Tabs items={periodItems} selected={params.period} type="pill" onSelect={handlePeriod} />
        </div>

        <AnalyticsHighlight series={data.series} sources={data.sources} works={data.works} />

        <AnalyticsAi key={`${params.period}-${params.mediaType}`} target={{ type: 'all', params }} />

        <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} />

        <div className={style.columns}>
          <AnalyticsSources sources={data.sources} />
          <AnalyticsViewer series={data.series} period={params.period} countedFrom={data.countedFrom} />
        </div>

        <AnalyticsLayer layer={data.viewerLayer} previousLayer={data.previousViewerLayer} />

        <AnalyticsFunnel series={data.series} />

        <AnalyticsSourceTrend sources={data.sources} countedFrom={data.countedFrom} />

        <AnalyticsSubscriber series={data.series} period={params.period} countedFrom={data.countedFrom} />

        {data.posts.length > 0 && <AnalyticsPost series={data.series} posts={data.posts} countedFrom={data.countedFrom} />}

        <AnalyticsWeekday series={data.series} countedFrom={data.countedFrom} />

        <section className={style.section}>
          <div className={style.section_head}>
            <h2 className={style.section_title}>{t('manage.analytics.works')}</h2>
            <Link href="/manage/analytics/compare" className={style.title_link}>
              {t('manage.analytics.compareLink')}
            </Link>
          </div>
          <DataTable datas={works} columns={columns} rowKey={(w) => `${w.mediaType}-${w.ulid}`} />
        </section>

        {data.sales.length > 0 && <AnalyticsSale sales={data.sales} period={params.period} />}
      </div>
    </Main>
  )
}
