import { useTranslation } from 'react-i18next'
import { AnalyticsSaleOut } from 'api/schema/analytics'
import { AnalyticsPeriod, Currency } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import AnalyticsNote from '../Note'
import AnalyticsSection from '../Section'
import style from '../Analytics.module.scss'

interface Props {
  sales: AnalyticsSaleOut[]
  period: AnalyticsPeriod
  isEarning: boolean
}

export default function AnalyticsSale(props: Props): React.JSX.Element {
  const { sales, period, isEarning } = props

  const { t, i18n } = useTranslation()
  const { formatCount } = useAnalytics()

  const rows = sales.map((sale, i) => ({ ...sale, rank: i + 1 }))
  const columns: Column<AnalyticsSaleOut & { rank: number }>[] = [
    { key: 'rank', header: t('manage.analytics.rank'), className: style.rank, cell: (s) => s.rank },
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: cx(table.thumbnail, style.thumbnail), cell: (s) => <ExImage src={s.thumbnail} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (s) => s.title,
      className: cx(table.title, style.title),
      cell: (s) => (
        <Link href={`/manage/analytics/${mediaPathMap[s.mediaType]}/${s.ulid}?period=${period}`} className={table.title_link}>
          {s.title}
        </Link>
      ),
    },
    { key: 'type', header: t('manage.table.type'), className: style.type, cell: (s) => s.mediaType },
    { key: 'saleCount', header: t('manage.analytics.saleCount'), align: 'right', className: style.count, cellClass: table.number, cell: (s) => formatCount(s.saleCount) },
    { key: 'amount', header: t('manage.analytics.saleAmount'), align: 'right', className: style.count, cellClass: table.number, cell: (s) => formatPrice(s.amount, Currency.Jpy, i18n.language) },
  ]

  return (
    <AnalyticsSection title={t('manage.analytics.sales')}>
      {sales.length === 0 ? (
        <AnalyticsNote>{t(isEarning ? 'manage.analytics.saleEmpty' : 'manage.analytics.earningEmpty')}</AnalyticsNote>
      ) : (
        <DataListTable table={{ datas: rows, columns, rowKey: (s) => `${s.mediaType}-${s.ulid}` }} />
      )}
    </AnalyticsSection>
  )
}
