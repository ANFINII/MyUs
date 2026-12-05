import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsIn, AnalyticsOut, AnalyticsWorkOut } from 'api/schema/analytics'
import { AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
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
import AnalyticsSale from './Sale'
import AnalyticsSourceTrend from './SourceTrend'
import AnalyticsSources from './Sources'
import AnalyticsSubscriber from './Subscriber'
import AnalyticsSummary from './Summary'
import AnalyticsViewer from './Viewer'
import AnalyticsWeekday from './Weekday'

type BlockKey = 'highlight' | 'ai' | 'summary' | 'sources' | 'viewer' | 'layer' | 'funnel' | 'sourceTrend' | 'subscriber' | 'post' | 'weekday' | 'works' | 'sales'

interface Props {
  params: AnalyticsIn
  isPlan: boolean
  data?: AnalyticsOut
}

export default function ManageAnalytics(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const [hiddens, setHiddens] = useState<BlockKey[]>([])
  const { periodItems, formatCount, reachCards, countCards, watchCards, viewerCards, gainedLostCards, userpageCard, earningCard } = useAnalytics()

  const blockLabels: Record<BlockKey, string> = {
    highlight: t('manage.analytics.highlight'),
    ai: t('manage.analytics.ai'),
    summary: t('manage.analytics.blockSummary'),
    sources: t('manage.analytics.sources'),
    viewer: t('manage.analytics.viewer'),
    layer: t('manage.analytics.layer'),
    funnel: t('manage.analytics.funnel'),
    sourceTrend: t('manage.analytics.sourceTrend'),
    subscriber: t('manage.analytics.subscriber'),
    post: t('manage.analytics.post'),
    weekday: t('manage.analytics.weekday'),
    works: t('manage.analytics.works'),
    sales: t('manage.analytics.sales'),
  }
  const isShown = (key: BlockKey) => !hiddens.includes(key)
  const handleHide = (key: BlockKey) => () => setHiddens([...hiddens, key])
  const handleShow = (key: BlockKey) => () => setHiddens(hiddens.filter((hidden) => hidden !== key))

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

        {isShown('highlight') && (
          <AnalyticsBlock onHide={handleHide('highlight')}>
            <AnalyticsHighlight series={data.series} sources={data.sources} works={data.works} />
          </AnalyticsBlock>
        )}

        {isShown('ai') && (
          <AnalyticsBlock onHide={handleHide('ai')}>
            <AnalyticsAi key={`${params.period}-${params.mediaType}`} target={{ type: 'all', params }} />
          </AnalyticsBlock>
        )}

        {isShown('summary') && (
          <AnalyticsBlock onHide={handleHide('summary')}>
            <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} />
          </AnalyticsBlock>
        )}

        {(isShown('sources') || isShown('viewer')) && (
          <div className={style.columns}>
            {isShown('sources') && (
              <AnalyticsBlock onHide={handleHide('sources')}>
                <AnalyticsSources sources={data.sources} />
              </AnalyticsBlock>
            )}
            {isShown('viewer') && (
              <AnalyticsBlock onHide={handleHide('viewer')}>
                <AnalyticsViewer series={data.series} period={params.period} countedFrom={data.countedFrom} />
              </AnalyticsBlock>
            )}
          </div>
        )}

        {isShown('layer') && (
          <AnalyticsBlock onHide={handleHide('layer')}>
            <AnalyticsLayer layer={data.viewerLayer} previousLayer={data.previousViewerLayer} />
          </AnalyticsBlock>
        )}

        {isShown('funnel') && (
          <AnalyticsBlock onHide={handleHide('funnel')}>
            <AnalyticsFunnel series={data.series} />
          </AnalyticsBlock>
        )}

        {isShown('sourceTrend') && (
          <AnalyticsBlock onHide={handleHide('sourceTrend')}>
            <AnalyticsSourceTrend sources={data.sources} countedFrom={data.countedFrom} />
          </AnalyticsBlock>
        )}

        {isShown('subscriber') && (
          <AnalyticsBlock onHide={handleHide('subscriber')}>
            <AnalyticsSubscriber series={data.series} period={params.period} countedFrom={data.countedFrom} />
          </AnalyticsBlock>
        )}

        {isShown('post') && data.posts.length > 0 && (
          <AnalyticsBlock onHide={handleHide('post')}>
            <AnalyticsPost series={data.series} posts={data.posts} countedFrom={data.countedFrom} />
          </AnalyticsBlock>
        )}

        {isShown('weekday') && (
          <AnalyticsBlock onHide={handleHide('weekday')}>
            <AnalyticsWeekday series={data.series} countedFrom={data.countedFrom} />
          </AnalyticsBlock>
        )}

        {isShown('works') && (
          <AnalyticsBlock onHide={handleHide('works')}>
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
        )}

        {isShown('sales') && data.sales.length > 0 && (
          <AnalyticsBlock onHide={handleHide('sales')}>
            <AnalyticsSale sales={data.sales} period={params.period} />
          </AnalyticsBlock>
        )}

        {hiddens.length > 0 && (
          <section className={style.section}>
            <h2 className={style.section_title}>{t('manage.analytics.hidden')}</h2>
            <div className={style.hidden_list}>
              {hiddens.map((key) => (
                <Button key={key} name={t('manage.analytics.show', { name: blockLabels[key] })} size="s" onClick={handleShow(key)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </Main>
  )
}
