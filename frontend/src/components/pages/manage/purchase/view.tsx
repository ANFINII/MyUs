import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getHires, getPictureUrl } from 'api/internal/media/common'
import { ChannelOut } from 'api/schema/channel'
import { PaymentMembershipJoinOut, PaymentPurchaseOut, PaymentSellerPurchaseOut } from 'api/schema/payment'
import { FetchError, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { toDate } from 'utils/functions/datetime'
import { downloadUrls } from 'utils/functions/file'
import { formatPrice, SaleWorkItem, saleWorkItems } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Badge from 'components/parts/Badge'
import ButtonCircle from 'components/parts/Button/Circle'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import IconDownload from 'components/parts/Icon/Download'
import Tabs from 'components/parts/Tabs'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import TextLink from 'components/widgets/TextLink'
import SalesCsv from './SalesCsv'
import style from './Purchase.module.scss'
import ManageHeader from '../_container/Header'

type TabKey = 'purchase' | 'sale' | 'membership'

type Media = Pick<PaymentPurchaseOut, 'mediaType' | 'ulid' | 'title' | 'thumbnail'>

interface Props {
  purchases: PaymentPurchaseOut[]
  sales: PaymentSellerPurchaseOut[]
  joins: PaymentMembershipJoinOut[]
  channels: ChannelOut[]
  isSale: boolean
}

export default function ManagePurchase(props: Props): React.JSX.Element {
  const { purchases, sales, joins, channels, isSale } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { formatDatetime, formatNumericDate } = useDatetime()
  const [tab, setTab] = useState<TabKey>('purchase')
  const [channel, setChannel] = useState<string>('')

  const tabItems = [
    { key: 'purchase' as const, label: t('manage.purchaseTab.purchase') },
    ...(isSale ? [{ key: 'sale' as const, label: t('manage.purchaseTab.sale') }] : []),
    { key: 'membership' as const, label: t('manage.purchaseTab.membership') },
  ]

  const channelOptions = [{ label: t('manage.analytics.all'), value: '' }, ...channels.map((c) => ({ label: c.name, value: c.ulid }))]
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannel(e.target.value)

  const handleDownload = async (p: PaymentPurchaseOut) => {
    if (p.mediaType === MediaType.Audio) {
      const ret = await getHires(p.ulid)
      if (ret.isErr()) {
        handleToast(errorMessage(ret.error, FetchError.Get), true)
        return
      }
      router.push(ret.value.url)
      return
    }
    const ret = await getPictureUrl(p.ulid)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    downloadUrls(ret.value.urls)
  }

  const mediaColumns = <T extends Media>(): Column<T>[] => [
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: table.thumbnail, cell: (p) => <ExImage src={p.thumbnail} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (p) => p.title,
      className: table.title,
      cell: (p) => <TextLink href={`/media/${mediaPathMap[p.mediaType]}/${p.ulid}`}>{p.title}</TextLink>,
    },
  ]

  const typeColumn = <T extends Media>(): Column<T> => ({ key: 'type', header: t('manage.table.type'), className: table.normal, cell: (p) => p.mediaType })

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
    typeColumn<PaymentPurchaseOut>(),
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
      key: 'download',
      header: t('manage.table.download'),
      align: 'center',
      className: table.narrow,
      cellClass: table.detail,
      cell: (p) =>
        p.mediaType === MediaType.Audio || p.mediaType === MediaType.Picture ? (
          <ButtonCircle title={t('action.download')} icon={<IconDownload size="20" />} background="row_gray" className={style.download} onClick={() => handleDownload(p)} />
        ) : (
          '-'
        ),
    },
    detailColumn<PaymentPurchaseOut>(),
    {
      key: 'expiresAt',
      header: t('manage.table.deadline'),
      sortable: true,
      sortValue: (p) => (p.expiresAt ? toDate(p.expiresAt).getTime() : 0),
      className: table.datetime,
      cell: (p) => (p.expiresAt ? formatDatetime(p.expiresAt) : '-'),
    },
    {
      key: 'createdAt',
      header: t('manage.table.purchasedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.createdAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.createdAt),
    },
  ]

  const saleColumns: Column<SaleWorkItem>[] = [
    ...mediaColumns<SaleWorkItem>(),
    typeColumn<SaleWorkItem>(),
    {
      key: 'unitPrice',
      header: t('manage.table.unitPrice'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.unitPrice,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.unitPrice, p.currency, i18n.language),
    },
    {
      key: 'count',
      header: t('manage.table.saleCount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.count,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => p.count,
    },
    {
      key: 'amount',
      header: t('manage.table.totalPrice'),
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
    detailColumn<SaleWorkItem>(),
    {
      key: 'createdAt',
      header: t('manage.table.lastSoldAt'),
      sortable: true,
      sortValue: (p) => toDate(p.createdAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.createdAt),
    },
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
    {
      key: 'periodEndsAt',
      header: t('manage.table.renewalAt'),
      sortable: true,
      sortValue: (p) => toDate(p.periodEndsAt).getTime(),
      className: table.datetime,
      cell: (p) => (p.isCanceled ? t('manage.membership.endsOn', { date: formatNumericDate(p.periodEndsAt) }) : formatNumericDate(p.periodEndsAt)),
    },
    {
      key: 'startedAt',
      header: t('manage.table.joinedAt'),
      sortable: true,
      sortValue: (p) => toDate(p.startedAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.startedAt),
    },
  ]

  return (
    <Main title="Purchase" type="table" isFooter={false} button={<ManageHeader ulid={channel} options={tab === 'sale' && channels.length > 1 ? channelOptions : undefined} onChange={handleChannel} />}>
      <div className={style.bar}>
        <Tabs items={tabItems} selected={tab} type="pill" size="s" onSelect={setTab} />
        {tab === 'sale' && <SalesCsv />}
      </div>
      {tab === 'purchase' && (
        <DataListTable table={{ datas: purchases, columns: purchaseColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} />
      )}
      {tab === 'sale' && <DataListTable table={{ datas: saleWorkItems(channel === '' ? sales : sales.filter((p) => p.channel.ulid === channel)), columns: saleColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}` }} />}
      {tab === 'membership' && <DataListTable table={{ datas: joins, columns: joinColumns, rowKey: (p) => `${p.channel.ulid}-${toDate(p.startedAt).getTime()}` }} />}
    </Main>
  )
}
