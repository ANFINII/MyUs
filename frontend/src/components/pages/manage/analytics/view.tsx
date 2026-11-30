import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AnalyticsOut, AnalyticsParams, AnalyticsWork } from 'types/internal/analytics'
import { AnalyticsMetric, AnalyticsPeriod, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Chart from 'components/parts/Chart'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import Tabs from 'components/parts/Tabs'
import PlanHint from 'components/widgets/PlanHint'
import style from './Analytics.module.scss'

type CardKey = 'view' | 'like' | 'comment' | 'subscriber' | 'follower' | 'earning'

interface Card {
  key: CardKey
  label: string
  total: string
  note: string
  isUp?: boolean
  values: number[]
  formatValue: (value: number) => string
}

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0)

const diff = (gained: number[], lost: number[]): number[] => gained.map((value, i) => value - (lost[i] ?? 0))

interface Props {
  params: AnalyticsParams
  isPlan: boolean
  data?: AnalyticsOut
}

export default function ManageAnalytics(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const [cardKey, setCardKey] = useState<CardKey>('view')

  const handlePeriod = (period: AnalyticsPeriod) => router.push({ pathname: router.pathname, query: { ...router.query, period } })
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined } })
  }

  const formatCount = (value: number) => value.toLocaleString(i18n.language)
  const formatSigned = (value: number) => (value > 0 ? '+' : '') + formatCount(value)
  const rateNote = (total: number, previous: number) => {
    if (previous === 0) return { note: '' }
    const rate = Math.round(((total - previous) / Math.abs(previous)) * 100)
    return { note: t('manage.analytics.rate', { rate: `${rate >= 0 ? '+' : ''}${rate}%` }), isUp: rate >= 0 }
  }

  const periodItems = (Object.keys(AnalyticsPeriod) as (keyof typeof AnalyticsPeriod)[]).map((name) => ({ key: AnalyticsPeriod[name], label: t(`manage.analytics.period.${name}`) }))
  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const seriesMap = new Map(data.series.map((s) => [s.metric, s]))
  const counts = (metric: AnalyticsMetric) => seriesMap.get(metric)?.counts ?? []
  const previous = (metric: AnalyticsMetric) => seriesMap.get(metric)?.previousTotal ?? 0
  const gainedLostCard = (key: CardKey, label: string, gained: AnalyticsMetric, lost: AnalyticsMetric): Card => {
    const values = diff(counts(gained), counts(lost))
    const note = t('manage.analytics.gainedLost', { gained: formatCount(sum(counts(gained))), lost: formatCount(sum(counts(lost))) })
    return { key, label, total: formatSigned(sum(values)), note, values, formatValue: formatCount }
  }

  const views = counts(AnalyticsMetric.View)
  const likes = diff(counts(AnalyticsMetric.Like), counts(AnalyticsMetric.Unlike))
  const comments = counts(AnalyticsMetric.Comment)
  const cards: Card[] = [
    { key: 'view', label: t('manage.table.view'), total: formatCount(sum(views)), ...rateNote(sum(views), previous(AnalyticsMetric.View)), values: views, formatValue: formatCount },
    {
      key: 'like',
      label: t('manage.table.like'),
      total: formatCount(sum(likes)),
      ...rateNote(sum(likes), previous(AnalyticsMetric.Like) - previous(AnalyticsMetric.Unlike)),
      values: likes,
      formatValue: formatCount,
    },
    { key: 'comment', label: t('manage.analytics.comment'), total: formatCount(sum(comments)), ...rateNote(sum(comments), previous(AnalyticsMetric.Comment)), values: comments, formatValue: formatCount },
    gainedLostCard('subscriber', t('manage.analytics.subscriber'), AnalyticsMetric.Subscribe, AnalyticsMetric.Unsubscribe),
    gainedLostCard('follower', t('manage.analytics.follower'), AnalyticsMetric.Follow, AnalyticsMetric.Unfollow),
  ]
  const earning = data.earning
  if (earning) {
    const formatEarning = (value: number) => formatPrice(value, earning.currency, i18n.language)
    cards.push({ key: 'earning', label: t('manage.analytics.earning'), total: formatEarning(sum(earning.counts)), ...rateNote(sum(earning.counts), earning.previousTotal), values: earning.counts, formatValue: formatEarning })
  }
  const card = cards.find((c) => c.key === cardKey) ?? cards[0]!

  const dayLabel = (offset: number) => {
    const date = new Date(data.countedFrom)
    date.setDate(date.getDate() + offset)
    return date.toLocaleDateString(i18n.language, { month: 'numeric', day: 'numeric' })
  }
  const lastIndex = card.values.length - 1
  const chartLabels = [dayLabel(0), dayLabel(Math.floor(lastIndex / 2)), dayLabel(lastIndex)]

  const works = data.works.map((work, i) => ({ ...work, rank: i + 1 }))
  const columns: Column<AnalyticsWork & { rank: number }>[] = [
    { key: 'rank', header: t('manage.analytics.rank'), className: style.rank, cell: (w) => w.rank },
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: style.thumbnail, cell: (w) => w.image && <ExImage src={w.image} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      className: style.title,
      cell: (w) => (
        <Link href={`/media/${mediaPathMap[w.mediaType]}/${w.ulid}`} className={style.title_link}>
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
          <SelectBox label={t('manage.analytics.media')} value={params.mediaType ?? ''} options={mediaTypeOptions} size="s" onChange={handleMediaType} />
          <Tabs items={periodItems} selected={params.period} onSelect={handlePeriod} />
        </div>

        <div className={style.cards}>
          {cards.map((c) => (
            <button key={c.key} type="button" className={cx(style.card, c.key === card.key && style.active)} onClick={() => setCardKey(c.key)}>
              <span className={style.card_label}>{c.label}</span>
              <span className={style.card_total}>{c.total}</span>
              {c.note && <span className={cx(style.card_note, c.isUp === true && style.up, c.isUp === false && style.down)}>{c.note}</span>}
            </button>
          ))}
        </div>

        <section className={style.section}>
          <h2 className={style.section_title}>{t('manage.analytics.trend', { name: card.label })}</h2>
          <Chart label={t('manage.analytics.trend', { name: card.label })} values={card.values} labels={chartLabels} formatValue={card.formatValue} />
          <p className={style.note}>{t('manage.analytics.note')}</p>
        </section>

        <section className={style.section}>
          <h2 className={style.section_title}>{t('manage.analytics.works')}</h2>
          <DataTable datas={works} columns={columns} rowKey={(w) => `${w.mediaType}-${w.ulid}`} />
        </section>
      </div>
    </Main>
  )
}
