import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentMembershipJoinOut, PaymentMembershipMemberOut, PaymentPurchaseOut, PaymentSellerPurchaseOut } from 'api/schema/payment'
import { mediaPathMap } from 'utils/constants/map'
import { toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import Main from 'components/layout/Main'
import Badge from 'components/parts/Badge'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Tabs from 'components/parts/Tabs'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import TextLink from 'components/widgets/TextLink'
import SalesCsv from './SalesCsv'
import style from './Purchase.module.scss'

type TabKey = 'purchase' | 'sale' | 'membership'

type Media = Pick<PaymentPurchaseOut, 'mediaType' | 'ulid' | 'title' | 'thumbnail'>

interface Props {
  purchases: PaymentPurchaseOut[]
  sales: PaymentSellerPurchaseOut[]
  joins: PaymentMembershipJoinOut[]
  members: PaymentMembershipMemberOut[]
  isSale: boolean
}

export default function ManagePurchase(props: Props): React.JSX.Element {
  const { purchases, sales, joins, members, isSale } = props

  const { t, i18n } = useTranslation()
  const { formatDatetime, formatNumericDate } = useDatetime()
  const [tab, setTab] = useState<TabKey>('purchase')

  const tabItems = [
    { key: 'purchase' as const, label: t('manage.purchaseTab.purchase') },
    ...(isSale ? [{ key: 'sale' as const, label: t('manage.purchaseTab.sale') }] : []),
    { key: 'membership' as const, label: t('manage.purchaseTab.membership') },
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

  const joinColumns: Column<PaymentMembershipJoinOut>[] = [
    {
      key: 'channel',
      header: t('manage.table.channel'),
      className: table.title,
      cell: (p) => <TextLink href={`/userpage/${p.channel.owner.ulid}?channel=${p.channel.ulid}`}>{p.channel.name}</TextLink>,
    },
    {
      key: 'price',
      header: t('manage.table.monthly'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.price.amount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.price.amount, p.price.currency, i18n.language),
    },
    {
      key: 'startedAt',
      header: t('manage.table.joinedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.startedAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.startedAt),
    },
    {
      key: 'periodEndsAt',
      header: t('manage.table.renewalAt'),
      sortable: true,
      sortValue: (p) => toDate(p.periodEndsAt).getTime(),
      className: table.datetime,
      cell: (p) => (p.isCanceled ? t('manage.membership.endsOn', { date: formatNumericDate(p.periodEndsAt) }) : formatNumericDate(p.periodEndsAt)),
    },
    {
      key: 'status',
      header: t('manage.table.status'),
      className: table.narrow,
      cell: (p) => <Badge label={p.isCanceled ? t('manage.membership.canceled') : t('manage.membership.active')} color={p.isCanceled ? 'gray' : 'green'} />,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: table.narrow,
      cellClass: table.detail,
      cell: (p) => <ButtonLink href={`/userpage/${p.channel.owner.ulid}?channel=${p.channel.ulid}`} background="row_gray" />,
    },
  ]

  const memberColumns: Column<PaymentMembershipMemberOut>[] = [
    {
      key: 'startedAt',
      header: t('manage.table.joinedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.startedAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.startedAt),
    },
    {
      key: 'months',
      header: t('manage.table.months'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.months,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => p.months,
    },
    {
      key: 'status',
      header: t('manage.table.status'),
      className: table.narrow,
      cell: (p) => <Badge label={p.isCanceled ? t('manage.membership.canceled') : t('manage.membership.active')} color={p.isCanceled ? 'gray' : 'green'} />,
    },
  ]

  return (
    <Main title="Purchase" type="table" isFooter={false}>
      <div className={style.bar}>
        <Tabs items={tabItems} selected={tab} type="pill" onSelect={setTab} />
        {tab === 'sale' && <SalesCsv />}
      </div>
      {tab === 'purchase' && (
        <DataListTable table={{ datas: purchases, columns: purchaseColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />
      )}
      {tab === 'sale' && <DataListTable table={{ datas: sales, columns: saleColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />}
      {tab === 'membership' && (
        <>
          <h2 className={style.heading}>{t('manage.membership.join')}</h2>
          <DataListTable table={{ datas: joins, columns: joinColumns, rowKey: (p) => `${p.channel.ulid}-${toDate(p.startedAt).getTime()}` }} />
          {members.length > 0 && (
            <>
              <h2 className={style.heading}>{t('manage.membership.member')}</h2>
              <DataListTable table={{ datas: members, columns: memberColumns, rowKey: (p) => `${toDate(p.startedAt).getTime()}-${p.months}` }} />
            </>
          )}
        </>
      )}
    </Main>
  )
}
