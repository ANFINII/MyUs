import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentPurchaseOut, PaymentSellerPurchaseOut } from 'api/schema/payment'
import { mediaPathMap } from 'utils/constants/map'
import { toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import Main from 'components/layout/Main'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Tabs from 'components/parts/Tabs'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import TextLink from 'components/widgets/TextLink'
import style from './Purchase.module.scss'

type TabKey = 'purchase' | 'sale'

type Media = Pick<PaymentPurchaseOut, 'mediaType' | 'ulid' | 'title' | 'thumbnail'>

interface Props {
  purchases: PaymentPurchaseOut[]
  sales: PaymentSellerPurchaseOut[]
  isSale: boolean
}

export default function ManagePurchase(props: Props): React.JSX.Element {
  const { purchases, sales, isSale } = props

  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const [tab, setTab] = useState<TabKey>('purchase')

  const tabItems = [
    { key: 'purchase' as const, label: t('manage.purchaseTab.purchase') },
    { key: 'sale' as const, label: t('manage.purchaseTab.sale') },
  ]

  const mediaColumns = <T extends Media>(): Column<T>[] => [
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
  ]

  const detailColumn = <T extends Media>(): Column<T> => ({
    key: 'detail',
    header: t('manage.table.detail'),
    align: 'center',
    className: table.narrow,
    cellClass: table.detail,
    cell: (p) => <ButtonLink href={`/media/${mediaPathMap[p.mediaType]}/${p.ulid}`} background="row_gray" />,
  })

  const purchaseColumns: Column<PaymentPurchaseOut>[] = [
    ...mediaColumns<PaymentPurchaseOut>(),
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
    detailColumn<PaymentPurchaseOut>(),
  ]

  const saleColumns: Column<PaymentSellerPurchaseOut>[] = [
    ...mediaColumns<PaymentSellerPurchaseOut>(),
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
      key: 'fee',
      header: t('manage.table.fee'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.fee,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.fee, p.currency, i18n.language),
    },
    {
      key: 'earning',
      header: t('manage.table.earning'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.earning,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.earning, p.currency, i18n.language),
    },
    {
      key: 'createdAt',
      header: t('manage.table.purchasedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.createdAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.createdAt),
    },
    detailColumn<PaymentSellerPurchaseOut>(),
  ]

  return (
    <Main title="Purchase" type="table" isFooter={false}>
      {isSale && <Tabs items={tabItems} selected={tab} type="pill" className={style.tabs} onSelect={setTab} />}
      {(!isSale || tab === 'purchase') && (
        <DataListTable table={{ datas: purchases, columns: purchaseColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />
      )}
      {isSale && tab === 'sale' && (
        <DataListTable table={{ datas: sales, columns: saleColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />
      )}
    </Main>
  )
}
