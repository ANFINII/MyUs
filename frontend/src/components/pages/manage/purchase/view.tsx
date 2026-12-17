import { useTranslation } from 'react-i18next'
import { PaymentPurchaseOut } from 'api/schema/payment'
import { mediaPathMap } from 'utils/constants/map'
import { toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import Main from 'components/layout/Main'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import TextLink from 'components/widgets/TextLink'

interface Props {
  data: PaymentPurchaseOut[]
}

export default function ManagePurchase(props: Props): React.JSX.Element {
  const { data } = props

  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()

  const columns: Column<PaymentPurchaseOut>[] = [
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: table.thumbnail, cell: (p) => <ExImage src={p.thumbnail} width="96" height="54" /> },
    { key: 'type', header: t('manage.table.type'), className: table.normal, cell: (p) => p.mediaType },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (p) => p.title,
      className: table.title,
      cell: (p) => <TextLink href={`/media/${mediaPathMap[p.mediaType]}/${p.ulid}`}>{p.title}</TextLink>,
    },
    {
      key: 'channel',
      header: t('manage.table.channel'),
      className: table.normal,
      cell: (p) => <TextLink href={`/userpage/${p.channel.owner.ulid}?channel=${p.channel.ulid}`}>{p.channel.name}</TextLink>,
    },
    {
      key: 'amount',
      header: t('manage.table.price'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.amount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.amount, p.currency, i18n.language),
    },
    {
      key: 'createdAt',
      header: t('manage.table.purchasedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.createdAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.createdAt),
    },
    {
      key: 'expiresAt',
      header: t('manage.table.deadline'),
      sortable: true,
      sortValue: (p) => (p.expiresAt ? toDate(p.expiresAt).getTime() : 0),
      className: table.datetime,
      cell: (p) => (p.expiresAt ? formatDatetime(p.expiresAt) : '-'),
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: table.narrow,
      cellClass: table.detail,
      cell: (p) => <ButtonLink href={`/media/${mediaPathMap[p.mediaType]}/${p.ulid}`} background="row_gray" />,
    },
  ]

  return (
    <Main title="Purchase" type="table" isFooter={false}>
      <DataListTable table={{ datas: data, columns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />
    </Main>
  )
}
