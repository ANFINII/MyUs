import { useTranslation } from 'react-i18next'
import { AnalyticsCard } from 'types/internal/analytics'
import { AnalyticsEarningOut, AnalyticsSeriesOut, AnalyticsSourceOut } from 'api/schema/analytics'
import { AnalyticsMetric, AnalyticsPeriod, AnalyticsSource } from 'utils/constants/enum'
import { formatTime, toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'

interface PeriodItem {
  key: AnalyticsPeriod
  label: string
}

interface OutProps {
  periodItems: PeriodItem[]
  formatCount: (value: number) => string
  formatHours: (seconds: number) => string
  dateLabels: (countedFrom: Date, count: number, step: number) => string[]
  reachCards: (series: AnalyticsSeriesOut[], sources: AnalyticsSourceOut[]) => AnalyticsCard[]
  countCards: (series: AnalyticsSeriesOut[]) => AnalyticsCard[]
  watchCards: (series: AnalyticsSeriesOut[]) => AnalyticsCard[]
  viewerCards: (series: AnalyticsSeriesOut[]) => AnalyticsCard[]
  gainedLostCards: (series: AnalyticsSeriesOut[]) => AnalyticsCard[]
  userpageCard: (userpage: AnalyticsSeriesOut) => AnalyticsCard
  earningCard: (earning: AnalyticsEarningOut) => AnalyticsCard
  earningEmptyCard: () => AnalyticsCard
}

const CLICK_SOURCES = [AnalyticsSource.Home, AnalyticsSource.Search, AnalyticsSource.Userpage, AnalyticsSource.Collection, AnalyticsSource.Series, AnalyticsSource.Playlist, AnalyticsSource.WatchLater, AnalyticsSource.Relation]

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0)

const diff = (gained: number[], lost: number[]): number[] => gained.map((value, i) => value - (lost[i] ?? 0))

export function useAnalytics(): OutProps {
  const { t, i18n } = useTranslation()

  const periodItems = (Object.keys(AnalyticsPeriod) as (keyof typeof AnalyticsPeriod)[]).map((name) => ({ key: AnalyticsPeriod[name], label: t(`manage.analytics.period.${name}`) }))

  const formatCount = (value: number): string => value.toLocaleString(i18n.language)

  const dateLabels = (countedFrom: Date, count: number, step: number): string[] => {
    return Array.from({ length: count }, (_, i) => {
      const date = toDate(countedFrom)
      date.setDate(date.getDate() + i * step)
      return date.toLocaleDateString(i18n.language, { month: 'numeric', day: 'numeric' })
    })
  }

  const rateNote = (total: number, previous: number): { note: string; isUp?: boolean } => {
    if (previous === 0) return { note: '' }
    const rate = Math.round(((total - previous) / Math.abs(previous)) * 100)
    return { note: `${rate >= 0 ? '+' : ''}${rate}%`, isUp: rate >= 0 }
  }

  const seriesOf = (series: AnalyticsSeriesOut[], metric: AnalyticsMetric) => series.find((s) => s.metric === metric)
  const counts = (series: AnalyticsSeriesOut[], metric: AnalyticsMetric) => seriesOf(series, metric)?.counts ?? []
  const previousCounts = (series: AnalyticsSeriesOut[], metric: AnalyticsMetric) => seriesOf(series, metric)?.previousCounts ?? []

  const countCard = (key: string, label: string, values: number[], previousValues: number[]): AnalyticsCard => {
    return { key, label, total: formatCount(sum(values)), ...rateNote(sum(values), sum(previousValues)), values, previousValues, formatValue: formatCount }
  }

  const formatPercent = (value: number): string => `${(value * 100).toLocaleString(i18n.language, { maximumFractionDigits: 1 })}%`

  const reachCards = (series: AnalyticsSeriesOut[], sources: AnalyticsSourceOut[]): AnalyticsCard[] => {
    const impressions = counts(series, AnalyticsMetric.Impression)
    const impressionTotal = sum(impressions)
    const clickTotal = sum(sources.filter((s) => CLICK_SOURCES.includes(s.source)).map((s) => s.count))
    const rate = impressionTotal > 0 ? clickTotal / impressionTotal : 0
    const views = counts(series, AnalyticsMetric.View)
    const rates = impressions.map((impression, i) => (impression > 0 ? (views[i] ?? 0) / impression : 0))
    const previousImpressions = previousCounts(series, AnalyticsMetric.Impression)
    const previousViews = previousCounts(series, AnalyticsMetric.View)
    const previousRates = previousImpressions.map((impression, i) => (impression > 0 ? (previousViews[i] ?? 0) / impression : 0))
    return [
      countCard('impression', t('manage.analytics.impression'), impressions, previousImpressions),
      { key: 'ctr', label: t('manage.analytics.ctr'), total: formatPercent(rate), note: '', values: rates, previousValues: previousRates, formatValue: formatPercent },
    ]
  }

  const countCards = (series: AnalyticsSeriesOut[]): AnalyticsCard[] => [
    countCard('view', t('manage.table.view'), counts(series, AnalyticsMetric.View), previousCounts(series, AnalyticsMetric.View)),
    countCard(
      'like',
      t('manage.table.like'),
      diff(counts(series, AnalyticsMetric.Like), counts(series, AnalyticsMetric.Unlike)),
      diff(previousCounts(series, AnalyticsMetric.Like), previousCounts(series, AnalyticsMetric.Unlike)),
    ),
    countCard('comment', t('manage.analytics.comment'), counts(series, AnalyticsMetric.Comment), previousCounts(series, AnalyticsMetric.Comment)),
  ]

  const viewerCards = (series: AnalyticsSeriesOut[]): AnalyticsCard[] => [
    countCard('newViewer', t('manage.analytics.newViewer'), counts(series, AnalyticsMetric.NewViewer), previousCounts(series, AnalyticsMetric.NewViewer)),
    countCard('returningViewer', t('manage.analytics.returningViewer'), counts(series, AnalyticsMetric.ReturningViewer), previousCounts(series, AnalyticsMetric.ReturningViewer)),
  ]

  const formatHours = (seconds: number): string => t('manage.analytics.hours', { hours: (seconds / 3600).toLocaleString(i18n.language, { maximumFractionDigits: 1 }) })

  const watchCards = (series: AnalyticsSeriesOut[]): AnalyticsCard[] => {
    const watches = counts(series, AnalyticsMetric.Watch)
    const views = counts(series, AnalyticsMetric.View)
    const averages = watches.map((watch, i) => (views[i] ? watch / views[i]! : 0))
    const watchTotal = sum(watches)
    const viewTotal = sum(views)
    const previousWatches = previousCounts(series, AnalyticsMetric.Watch)
    const previousViews = previousCounts(series, AnalyticsMetric.View)
    const previousAverages = previousWatches.map((watch, i) => (previousViews[i] ? watch / previousViews[i]! : 0))
    const previousWatch = sum(previousWatches)
    const previousView = sum(previousViews)
    const average = viewTotal > 0 ? watchTotal / viewTotal : 0
    const previousAverage = previousView > 0 ? previousWatch / previousView : 0
    return [
      { key: 'watch', label: t('manage.analytics.watch'), total: formatHours(watchTotal), ...rateNote(watchTotal, previousWatch), values: watches, previousValues: previousWatches, formatValue: formatHours },
      { key: 'average', label: t('manage.analytics.average'), total: formatTime(average), ...rateNote(average, previousAverage), values: averages, previousValues: previousAverages, formatValue: formatTime },
    ]
  }

  const gainedLostCard = (key: string, label: string, gained: number[], lost: number[], previousGained: number[], previousLost: number[]): AnalyticsCard => {
    const values = diff(gained, lost)
    const total = sum(values)
    const note = t('manage.analytics.gainedLost', { gained: formatCount(sum(gained)), lost: formatCount(sum(lost)) })
    return { key, label, total: (total > 0 ? '+' : '') + formatCount(total), note, values, previousValues: diff(previousGained, previousLost), formatValue: formatCount }
  }

  const gainedLostCards = (series: AnalyticsSeriesOut[]): AnalyticsCard[] => [
    gainedLostCard('subscriber', t('manage.analytics.subscriber'), counts(series, AnalyticsMetric.Subscribe), counts(series, AnalyticsMetric.Unsubscribe), previousCounts(series, AnalyticsMetric.Subscribe), previousCounts(series, AnalyticsMetric.Unsubscribe)),
    gainedLostCard('follower', t('manage.analytics.follower'), counts(series, AnalyticsMetric.Follow), counts(series, AnalyticsMetric.Unfollow), previousCounts(series, AnalyticsMetric.Follow), previousCounts(series, AnalyticsMetric.Unfollow)),
  ]

  const userpageCard = (userpage: AnalyticsSeriesOut): AnalyticsCard => countCard('userpage', t('manage.analytics.userpage'), userpage.counts, userpage.previousCounts)

  const earningCard = (earning: AnalyticsEarningOut): AnalyticsCard => {
    const formatEarning = (value: number) => formatPrice(value, earning.currency, i18n.language)
    const total = sum(earning.counts)
    return { key: 'earning', label: t('manage.analytics.earning'), total: formatEarning(total), ...rateNote(total, sum(earning.previousCounts)), values: earning.counts, previousValues: earning.previousCounts, formatValue: formatEarning }
  }

  const earningEmptyCard = (): AnalyticsCard => ({ key: 'earning', label: t('manage.analytics.earning'), total: '—', note: '', sub: t('manage.analytics.earningEmpty'), values: [], previousValues: [], formatValue: formatCount })

  return { periodItems, formatCount, formatHours, dateLabels, reachCards, countCards, watchCards, viewerCards, gainedLostCards, userpageCard, earningCard, earningEmptyCard }
}
