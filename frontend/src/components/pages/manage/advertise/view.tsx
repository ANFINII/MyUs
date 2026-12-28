import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { deleteAdvertises } from 'api/internal/advertise'
import { AdvertiseOut, AdvertiseListOut } from 'api/schema/advertise'
import { AdStatus, AdType } from 'utils/constants/enum'
import { isAdRunning } from 'utils/functions/advertise'
import { adTypeParam } from 'utils/functions/common'
import { dateLocal, toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import { usePagination } from 'components/hooks/usePagination'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import { useSelectDelete } from 'components/hooks/useSelectDelete'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Toggle from 'components/parts/Input/Toggle'
import DataListTable from 'components/widgets/DataListTable'
import style from 'components/widgets/DataListTable/DataListTable.module.scss'
import ListCard from 'components/widgets/ListCard'
import SelectionBar from 'components/widgets/SelectionBar'
import TextLink from 'components/widgets/TextLink'
import ManageHeader from '../_container/Header'

interface Props {
  data: AdvertiseListOut
  page: number
}

export default function ManageAdvertises(props: Props): React.JSX.Element {
  const { data, page } = props
  const { total, items } = data

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const isReflecting = useReflect(items.some((a) => a.ulid === router.query.paid && a.status === AdStatus.Pending), queryKeys.manageAdvertiseAll)
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete } = useSelectDelete(queryKeys.manageAdvertiseAll, (ulids) => deleteAdvertises({ ulids }))

  const [search, setSearch] = useState<string>(String(router.query.search ?? ''))

  const typeOptions = [
    { label: t('filter.all'), value: '' },
    { label: t('manage.advertise.allShort'), value: AdType.All },
    { label: t('manage.advertise.oneShort'), value: AdType.One },
  ]

  const filterItems = [{ key: 'type', label: t('manage.table.type'), value: adTypeParam(router.query) ?? '', options: typeOptions }]

  const handleFilter = (values: Record<string, string>) => router.push({ pathname: router.pathname, query: { ...router.query, type: values.type || undefined, page: 1 } })
  const handleSearchText = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSearch = () => router.push({ pathname: router.pathname, query: { ...router.query, search: search || undefined, page: 1 } })
  const handleCreate = () => router.push('/manage/advertise/create')
  const handleApply = (advertise: AdvertiseOut) => router.push(`/manage/advertise/${advertise.ulid}`)
  const handleReport = (advertise: AdvertiseOut) => router.push(`/manage/advertise/${advertise.ulid}/report`)

  const statusCell = (advertise: AdvertiseOut): React.ReactNode => {
    if (advertise.status === AdStatus.Pending) {
      return <Button name={t('action.apply')} color="purple" size="s" loading={isReflecting && advertise.ulid === router.query.paid} onClick={() => handleApply(advertise)} />
    }
    if (advertise.status === AdStatus.Canceled) return t('manage.advertise.statusCanceled')
    return isAdRunning(advertise) ? t('manage.advertise.statusActive') : t('manage.advertise.statusEnded')
  }

  const columns: Column<AdvertiseOut>[] = [
    {
      key: 'thumbnail',
      header: t('manage.table.image'),
      className: style.thumbnail,
      cell: (a) => <ExImage src={a.image} width="96" height="54" />,
    },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (a) => a.title,
      className: style.title,
      cell: (a) => (
        <TextLink href={`/manage/advertise/${a.ulid}`}>
          {a.title}
        </TextLink>
      ),
    },
    {
      key: 'type',
      header: t('manage.table.type'),
      align: 'center',
      className: style.normal,
      cell: (a) => (a.type === AdType.All ? t('manage.advertise.allShort') : t('manage.advertise.oneShort')),
    },
    {
      key: 'url',
      header: 'URL',
      className: style.content,
      cell: (a) => a.url,
    },
    {
      key: 'impression',
      header: t('manage.table.impression'),
      align: 'right',
      sortable: true,
      sortValue: (a) => a.impression,
      className: style.normal,
      cellClass: style.number,
      cell: (a) => a.impression,
    },
    {
      key: 'viewCount',
      header: t('manage.table.click'),
      align: 'right',
      sortable: true,
      sortValue: (a) => a.viewCount,
      className: style.normal,
      cellClass: style.number,
      cell: (a) => a.viewCount,
    },
    {
      key: 'report',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.normal,
      cell: (a) => (a.type === AdType.All && a.status !== AdStatus.Pending ? <Button name={t('manage.advertise.reportOpen')} size="s" onClick={() => handleReport(a)} /> : '-'),
    },
    {
      key: 'endsOn',
      header: t('manage.table.displayPeriod'),
      align: 'center',
      className: style.normal,
      cell: (a) => (a.endsOn ? dateLocal(a.endsOn) : '-'),
    },
    {
      key: 'status',
      header: t('manage.table.status'),
      align: 'center',
      className: style.normal,
      cell: statusCell,
    },
    {
      key: 'price',
      header: t('manage.table.price'),
      align: 'right',
      className: style.normal,
      cellClass: style.number,
      cell: (a) => (a.type === AdType.All ? formatPrice(a.price.amount, a.price.currency, i18n.language) : '-'),
    },
    {
      key: 'isPublished',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (a) => (a.isPublished ? 1 : 0),
      className: style.narrow,
      cellClass: style.publish,
      cell: (a) => (
        <div className={style.publish_inner}>
          <Toggle isActive={a.isPublished} disable />
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: t('manage.table.createdAt'),
      sortable: true,
      sortValue: (a) => toDate(a.createdAt).getTime(),
      className: style.datetime,
      cell: (a) => formatDatetime(a.createdAt),
    },
  ]

  const button = (
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" size="s" onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Advertise" type="table" isFooter={false} button={button}>
      <ListCard
        search={{ value: search, placeholder: t('filter.searchTitle'), onChange: handleSearchText, onSearch: handleSearch }}
        filter={{ items: filterItems, onApply: handleFilter }}
      >
        <DataListTable
          table={{ datas: items, columns, rowKey: (a) => a.ulid }}
          selection={{ keys: selectedKeys, onChange: handleSelect }}
          pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
          isPlain
        />
      </ListCard>
      <SelectionBar count={selectedKeys.size} loading={isDeleting} onClear={handleClear} onDelete={handleDelete} />
    </Main>
  )
}
