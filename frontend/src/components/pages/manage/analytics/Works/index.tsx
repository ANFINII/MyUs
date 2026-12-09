import { useTranslation } from 'react-i18next'
import { AnalyticsWorkOut } from 'api/schema/analytics'
import { AnalyticsPeriod } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import AnalyticsSection from '../Section'
import style from '../Analytics.module.scss'

interface Props {
  works: AnalyticsWorkOut[]
  period: AnalyticsPeriod
}

export default function AnalyticsWorks(props: Props): React.JSX.Element {
  const { works, period } = props

  const { t } = useTranslation()
  const { formatCount } = useAnalytics()

  const rows = works.map((work, i) => ({ ...work, rank: i + 1 }))
  const columns: Column<AnalyticsWorkOut & { rank: number }>[] = [
    { key: 'rank', header: t('manage.analytics.rank'), className: style.rank, cell: (w) => w.rank },
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: cx(table.thumbnail, style.thumbnail), cell: (w) => <ExImage src={w.thumbnail} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (w) => w.title,
      className: cx(table.title, style.title),
      cell: (w) => (
        <Link href={`/manage/analytics/${mediaPathMap[w.mediaType]}/${w.ulid}?period=${period}`} className={table.title_link}>
          {w.title}
        </Link>
      ),
    },
    { key: 'type', header: t('manage.table.type'), className: style.type, cell: (w) => w.mediaType },
    { key: 'periodView', header: t('manage.analytics.periodView'), align: 'right', className: style.count, cellClass: table.number, cell: (w) => formatCount(w.periodViewCount) },
    { key: 'view', header: t('manage.table.view'), align: 'right', className: style.count, cellClass: table.number, cell: (w) => formatCount(w.viewCount) },
  ]

  return (
    <AnalyticsSection
      title={t('manage.analytics.works')}
      head={
        <Link href="/manage/analytics/compare" className={style.title_link}>
          {t('manage.analytics.compareLink')}
        </Link>
      }
    >
      <DataListTable table={{ datas: rows, columns, rowKey: (w) => `${w.mediaType}-${w.ulid}` }} />
    </AnalyticsSection>
  )
}
