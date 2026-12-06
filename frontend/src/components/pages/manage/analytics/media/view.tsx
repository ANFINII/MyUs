import { useTranslation } from 'react-i18next'
import { AnalyticsMediaOut } from 'api/schema/analytics'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { WATCH_MEDIA_TYPES } from 'utils/functions/common'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import Tabs from 'components/parts/Tabs'
import PlanHint from 'components/widgets/PlanHint'
import AnalyticsAi from '../Ai'
import AnalyticsSummary from '../Summary'
import AnalyticsRetention from '../graph/Retention'
import AnalyticsSources from '../graph/Sources'
import AnalyticsTrend from '../graph/Trend'
import style from '../Analytics.module.scss'

interface Props {
  period: AnalyticsPeriod
  isPlan: boolean
  data?: AnalyticsMediaOut
}

export default function ManageAnalyticsMedia(props: Props): React.JSX.Element {
  const { period, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { periodItems, formatCount, reachCards, countCards, watchCards } = useAnalytics()

  const handlePeriod = (value: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period: value } })

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const totals: Record<string, number> = { view: data.viewCount, like: data.likeCount }
  const [viewCard, ...reactionCards] = countCards(data.series).map((card) => {
    const total = totals[card.key]
    return total === undefined ? card : { ...card, sub: t('manage.analytics.total', { count: formatCount(total) }) }
  })
  const cards = [...reachCards(data.series, data.sources), viewCard!, ...(WATCH_MEDIA_TYPES.includes(data.mediaType) ? watchCards(data.series) : []), ...reactionCards]

  return (
    <Main title="Analytics" type="table" isFooter={false}>
      <div className={style.analytics}>
        <Link href={`/manage/analytics?period=${period}`} className={style.back}>
          {t('status.back')}
        </Link>

        <div className={style.filter}>
          <div className={style.media}>
            {data.image && <ExImage src={data.image} width="160" height="90" className={style.media_image} />}
            <div className={style.media_info}>
              <span className={style.media_meta}>
                {data.mediaType}・{t('manage.table.publishedAt')} {formatDatetime(data.publishedAt)}
              </span>
              <h2 className={style.media_title}>{data.title}</h2>
              <Link href={`/media/${mediaPathMap[data.mediaType]}/${data.ulid}`} className={style.title_link}>
                {t('manage.analytics.viewMedia')}
              </Link>
            </div>
          </div>
          <Tabs items={periodItems} selected={period} type="pill" onSelect={handlePeriod} />
        </div>

        <AnalyticsAi key={`${period}-${data.ulid}`} target={{ type: 'media', params: { period, mediaType: data.mediaType }, ulid: data.ulid }} />

        <AnalyticsSummary cards={cards} countedFrom={data.countedFrom} />

        <AnalyticsTrend series={data.series} countedFrom={data.countedFrom} />

        {WATCH_MEDIA_TYPES.includes(data.mediaType) && <AnalyticsRetention retention={data.retention} averageRetention={data.averageRetention} />}

        <AnalyticsSources sources={data.sources} />
      </div>
    </Main>
  )
}
