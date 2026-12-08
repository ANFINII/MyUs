import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteAdvertises } from 'api/internal/advertise'
import { postPaymentAdCheckout } from 'api/internal/payment'
import { AdvertiseOut, AdvertiseListOut } from 'api/schema/advertise'
import { AdStatus, AdType, FetchError } from 'utils/constants/enum'
import { isAdRunning } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
import { dateLocal, toDate } from 'utils/functions/datetime'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Toggle from 'components/parts/Input/Toggle'
import DataListTable from 'components/widgets/DataListTable'
import style from 'components/widgets/DataListTable/DataListTable.module.scss'
import SelectionBar from 'components/widgets/SelectionBar'
import ManageHeader from '../_container/Header'

interface Props {
  data: AdvertiseListOut
  page: number
}

export default function ManageAdvertises(props: Props): React.JSX.Element {
  const { data, page } = props
  const { total, items } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleEdit = (advertise: AdvertiseOut) => router.push(`/manage/advertise/${advertise.ulid}`)
  const handleCreate = () => router.push('/manage/advertise/create')

  const handlePay = async (advertise: AdvertiseOut) => {
    handleLoading(true)
    const ret = await postPaymentAdCheckout({ advertiseUlid: advertise.ulid, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const statusCell = (advertise: AdvertiseOut): React.ReactNode => {
    if (advertise.status === AdStatus.Pending) {
      return <Button color="green" size="s" name={t('manage.advertise.payShort')} loading={loading} onClick={() => handlePay(advertise)} />
    }
    if (advertise.status === AdStatus.Canceled) return t('manage.advertise.statusCanceled')
    return isAdRunning(advertise) ? t('manage.advertise.statusActive') : t('manage.advertise.statusEnded')
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return false

    handleLoading(true)
    const ret = await deleteAdvertises({ ulids })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAdvertiseAll })
    setSelectedKeys(new Set())
    handleLoading(false)
    return true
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
        <a className={style.title_link} onClick={() => handleEdit(a)}>
          {a.title}
        </a>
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
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Advertise" type="table" isFooter={false} button={button}>
      <DataListTable
        table={{ datas: items, columns, rowKey: (a) => a.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
      />
      <SelectionBar count={selectedKeys.size} loading={loading} onClear={() => setSelectedKeys(new Set())} onDelete={handleDeleteSubmit} />
    </Main>
  )
}
