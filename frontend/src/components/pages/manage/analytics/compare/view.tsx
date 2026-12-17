import { useTranslation } from 'react-i18next'
import { AnalyticsCompareIn, AnalyticsCompareOut, AnalyticsCompareWorkOut } from 'api/schema/analytics'
import { AnalyticsCompareMetric } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { cumulativeSum } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import LineChart from 'components/parts/LineChart'
import Tabs from 'components/parts/Tabs'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import PlanHint from 'components/widgets/PlanHint'
import TextLink from 'components/widgets/TextLink'
import AnalyticsAi from '../Ai'
import AnalyticsNote from '../Note'
import AnalyticsSection from '../Section'
import style from '../Analytics.module.scss'

const COMPARE_DAYS = [1, 7, 28]

interface Props {
  params: AnalyticsCompareIn
  isPlan: boolean
  data?: AnalyticsCompareOut
}

export default function ManageAnalyticsCompare(props: Props): React.JSX.Element {
  const { params, isPlan, data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { formatDate } = useDatetime()
  const { formatCount, formatHours } = useAnalytics()

  const handleBack = () => router.push('/manage/analytics')
  const handleMetric = (metric: AnalyticsCompareMetric) => router.push({ pathname: router.pathname, query: { ...router.query, metric } })

  if (!isPlan || !data) {
    return (
      <Main title="Analytics" type="table" isFooter={false} button={<Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />}>
        <PlanHint text={t('error.analyticsPlanRequired')} />
      </Main>
    )
  }

  const works = data.works.map((work) => ({ ...work, totals: cumulativeSum(work.counts) }))
  const length = Math.max(0, ...works.map((work) => work.totals.length))
  const labels = Array.from({ length }, (_, i) => t('manage.analytics.days', { count: i + 1 }))

  const metricItems = [
    { key: AnalyticsCompareMetric.View, label: t('manage.table.view') },
    { key: AnalyticsCompareMetric.Like, label: t('manage.table.like') },
    { key: AnalyticsCompareMetric.Watch, label: t('manage.analytics.watch') },
  ]

  const formatValue = params.metric === AnalyticsCompareMetric.Watch ? formatHours : formatCount
  const title = t('manage.analytics.compareTrend', { name: metricItems.find((item) => item.key === params.metric)?.label })

  const columns: Column<AnalyticsCompareWorkOut & { totals: number[] }>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (w) => w.title,
      className: cx(table.title, style.title),
      cell: (w) => (
        <TextLink href={`/manage/analytics/${mediaPathMap[w.mediaType]}/${w.ulid}`}>
          {w.title}
        </TextLink>
      ),
    },
    { key: 'publishedAt', header: t('manage.table.publishedAt'), className: style.count, cell: (w) => formatDate(w.publishedAt) },
    ...COMPARE_DAYS.map((days) => ({
      key: `day${days}`,
      header: t('manage.analytics.afterDays', { count: days }),
      align: 'right' as const,
      className: style.count,
      cellClass: table.number,
      cell: (w: AnalyticsCompareWorkOut & { totals: number[] }) => (w.totals[days - 1] === undefined ? '—' : formatValue(w.totals[days - 1]!)),
    })),
  ]

  return (
    <Main title="Analytics" type="table" isFooter={false} button={<Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />}>
      <div className={style.analytics}>
        <div className={style.filter}>
          <Tabs items={metricItems} selected={params.metric} type="pill" onSelect={handleMetric} />
        </div>

        <AnalyticsAi key={params.metric} target={{ type: 'compare', params }} />

        <AnalyticsSection title={title}>
          {works.length === 0 && <AnalyticsNote>{t('manage.analytics.empty')}</AnalyticsNote>}
          {works.length > 0 && <LineChart label={title} labels={labels} series={works.map((w) => ({ label: w.title, values: w.totals }))} formatValue={formatValue} />}
          <AnalyticsNote>{t('manage.analytics.compareNote')}</AnalyticsNote>
        </AnalyticsSection>

        <AnalyticsSection title={t('manage.analytics.compareTable')}>
          <DataListTable table={{ datas: works, columns, rowKey: (w) => `${w.mediaType}-${w.ulid}` }} />
        </AnalyticsSection>
      </div>
    </Main>
  )
}
