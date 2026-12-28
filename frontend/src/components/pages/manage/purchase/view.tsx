import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getHiresDownloadUrl, getPictureDownloadUrl } from 'api/internal/media/common'
import { ChannelOut } from 'api/schema/channel'
import { PaymentAdvertiseShareOut, PaymentMembershipJoinOut, PaymentPurchaseOut, PaymentSellerPurchaseOut } from 'api/schema/payment'
import { Currency, FetchError, MediaType } from 'utils/constants/enum'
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
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import IconDownload from 'components/parts/Icon/Download'
import Tabs from 'components/parts/Tabs'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import ListCard from 'components/widgets/ListCard'
import TextLink from 'components/widgets/TextLink'
import AdShareWorks from './AdShareWorks'
import SalesCsv from './SalesCsv'
import style from './Purchase.module.scss'
import ManageHeader from '../_container/Header'

type TabKey = 'purchase' | 'sale' | 'adShare' | 'membership'

type Media = Pick<PaymentPurchaseOut, 'mediaType' | 'ulid' | 'title' | 'thumbnail'>

interface Props {
  purchases: PaymentPurchaseOut[]
  sales: PaymentSellerPurchaseOut[]
  shares: PaymentAdvertiseShareOut[]
  joins: PaymentMembershipJoinOut[]
  channels: ChannelOut[]
  isSale: boolean
}

export default function ManagePurchase(props: Props): React.JSX.Element {
  const { purchases, sales, shares, joins, channels, isSale } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { formatDatetime, formatNumericDate } = useDatetime()
  const [search, setSearch] = useState<string>('')
  const [tab, setTab] = useState<TabKey>('purchase')
  const [channel, setChannel] = useState<string>('')
  const [mediaType, setMediaType] = useState<string>('')

  const tabItems = [
    { key: 'purchase' as const, label: t('manage.purchaseTab.purchase') },
    ...(isSale
      ? [
          { key: 'sale' as const, label: t('manage.purchaseTab.sale') },
          { key: 'adShare' as const, label: t('setting.mypage.adShare') },
        ]
      : []),
    { key: 'membership' as const, label: t('manage.purchaseTab.membership') },
  ]

  const channelOptions = [{ label: t('manage.analytics.all'), value: '' }, ...channels.map((c) => ({ label: c.name, value: c.ulid }))]
  const typeOptions = [{ label: t('filter.all'), value: '' }, ...Object.values(MediaType).map((value) => ({ label: value, value }))]

  const filterItems = [
    ...(tab === 'sale' && channels.length > 1 ? [{ key: 'channel', label: t('manage.table.channel'), value: channel, options: channelOptions }] : []),
    ...(tab === 'purchase' || tab === 'sale' ? [{ key: 'type', label: t('manage.table.type'), value: mediaType, options: typeOptions }] : []),
  ]

  const isMatch = (text: string): boolean => text.toLowerCase().includes(search.toLowerCase())
  const isType = (value: MediaType): boolean => mediaType === '' || value === mediaType

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)

  const handleFilter = (values: Record<string, string>) => {
    setChannel(values.channel ?? channel)
    setMediaType(values.type ?? '')
  }

  const handleTab = (key: TabKey) => {
    setTab(key)
    setSearch('')
    setMediaType('')
  }

  const handleDownload = async (p: PaymentPurchaseOut) => {
    if (p.mediaType === MediaType.Audio) {
      const ret = await getHiresDownloadUrl(p.ulid)
      if (ret.isErr()) {
        handleToast(errorMessage(ret.error, FetchError.Get), true)
        return
      }
      router.push(ret.value.url)
      return
    }
    const ret = await getPictureDownloadUrl(p.ulid)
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
          <ButtonCircle title={t('action.download')} icon={<IconDownload size="16" />} background="row_gray" className={style.download} onClick={() => handleDownload(p)} />
        ) : (
          '-'
        ),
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
    {
      key: 'createdAt',
      header: t('manage.table.lastSoldAt'),
      sortable: true,
      sortValue: (p) => toDate(p.createdAt).getTime(),
      className: table.datetime,
      cell: (p) => formatDatetime(p.createdAt),
    },
  ]

  const formatMonth = (month: string): string => toDate(`${month}-01T00:00:00`).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long' })

  const shareStatus = (p: PaymentAdvertiseShareOut) => {
    if (p.isEstimated) return <Badge label={t('manage.adShare.estimated')} color="blue" />
    if (p.transferredAt) return <Badge label={t('manage.adShare.transferred')} color="green" />
    return <Badge label={p.transferAmount > 0 ? t('manage.adShare.waiting') : t('manage.adShare.carriedOver')} color="gray" />
  }

  const shareColumns: Column<PaymentAdvertiseShareOut>[] = [
    {
      key: 'month',
      header: t('manage.adShare.month'),
      sortable: true,
      sortValue: (p) => p.month,
      className: table.normal,
      cell: (p) => formatMonth(p.month),
    },
    {
      key: 'amount',
      header: t('manage.adShare.amount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.amount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => formatPrice(p.amount, Currency.Jpy, i18n.language),
    },
    {
      key: 'transferAmount',
      header: t('manage.adShare.transferAmount'),
      align: 'right',
      sortable: true,
      sortValue: (p) => p.transferAmount,
      className: table.normal,
      cellClass: table.number,
      cell: (p) => (p.transferAmount > 0 ? formatPrice(p.transferAmount, Currency.Jpy, i18n.language) : '-'),
    },
    { key: 'status', header: t('manage.table.status'), className: table.normal, cell: shareStatus },
    {
      key: 'transferredAt',
      header: t('manage.adShare.transferredAt'),
      sortable: true,
      sortValue: (p) => (p.transferredAt ? toDate(p.transferredAt).getTime() : 0),
      className: table.datetime,
      cell: (p) => (p.transferredAt ? formatDatetime(p.transferredAt) : '-'),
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

  const searchProps = { value: search, onChange: handleSearch, placeholder: tab === 'membership' ? t('filter.searchChannel') : t('filter.searchTitle') }

  return (
    <Main title="Purchase" type="table" isFooter={false} button={<ManageHeader />}>
      <ListCard
        search={tab === 'adShare' ? undefined : searchProps}
        filter={{ items: filterItems, onApply: handleFilter }}
        tools={tab === 'sale' ? <SalesCsv /> : undefined}
        tabs={<Tabs items={tabItems} selected={tab} type="pill" size="s" onSelect={handleTab} />}
      >
        {tab === 'purchase' && (
          <DataListTable table={{ datas: purchases.filter((p) => isType(p.mediaType) && isMatch(p.title)), columns: purchaseColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}-${toDate(p.createdAt).getTime()}` }} isPlain />
        )}
        {tab === 'sale' && (
          <DataListTable table={{ datas: saleWorkItems(channel === '' ? sales : sales.filter((p) => p.channel.ulid === channel)).filter((p) => isType(p.mediaType) && isMatch(p.title)), columns: saleColumns, rowKey: (p) => `${p.mediaType}-${p.ulid}` }} isPlain />
        )}
        {tab === 'adShare' && <DataListTable table={{ datas: shares, columns: shareColumns, rowKey: (p) => p.month }} isPlain />}
        {tab === 'membership' && (
          <DataListTable table={{ datas: joins.filter((p) => isMatch(p.channel.name)), columns: joinColumns, rowKey: (p) => `${p.channel.ulid}-${toDate(p.startedAt).getTime()}` }} isPlain />
        )}
      </ListCard>
      {tab === 'adShare' && <AdShareWorks shares={shares} formatMonth={formatMonth} />}
    </Main>
  )
}
