import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Advertise, AdvertiseList } from 'types/internal/advertise'
import { deleteManageAdvertises } from 'api/internal/manage/delete'
import { postPaymentAdvertiseCheckout } from 'api/internal/payment'
import { AdvertiseStatus, AdvertiseType, FetchError } from 'utils/constants/enum'
import { isAdvertiseRunning } from 'utils/functions/advertise'
import { toLocale } from 'utils/functions/convert'
import { datetimeLocal } from 'utils/functions/datetime'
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
import style from '../Media.module.scss'
import ManageHeader from '../_container/Header'
import ManageTable from '../_container/Table'

interface Props {
  data: AdvertiseList
  page: number
}

export default function ManageAdvertises(props: Props): React.JSX.Element {
  const { data, page } = props
  const { items, total } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleModal = () => setIsModal(!isModal)
  const handleEdit = (advertise: Advertise) => router.push(`/manage/advertise/${advertise.ulid}`)
  const handleCreate = () => router.push('/manage/advertise/create')

  const handlePay = async (advertise: Advertise) => {
    handleLoading(true)
    const ret = await postPaymentAdvertiseCheckout({ advertiseUlid: advertise.ulid, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const statusCell = (advertise: Advertise): React.ReactNode => {
    if (advertise.status === AdvertiseStatus.Pending) {
      return <Button color="green" size="s" name={t('manage.advertise.payShort')} loading={loading} onClick={() => handlePay(advertise)} />
    }
    if (advertise.status === AdvertiseStatus.Canceled) return t('manage.advertise.statusCanceled')
    return isAdvertiseRunning(advertise) ? t('manage.advertise.statusActive') : t('manage.advertise.statusEnded')
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return

    handleLoading(true)
    const ret = await deleteManageAdvertises(ulids)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    setSelectedKeys(new Set())
    handleModal()
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAdvertiseAll })
  }

  const columns: Column<Advertise>[] = [
    {
      key: 'thumbnail',
      header: t('manage.table.image'),
      className: style.thumbnail,
      cell: (a) => a.image && <ExImage src={a.image} width="96" height="54" />,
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
      cell: (a) => (a.type === AdvertiseType.All ? t('manage.advertise.allShort') : t('manage.advertise.oneShort')),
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
      key: 'read',
      header: t('manage.table.click'),
      align: 'right',
      sortable: true,
      sortValue: (a) => a.read,
      className: style.normal,
      cellClass: style.number,
      cell: (a) => a.read,
    },
    {
      key: 'endsOn',
      header: t('manage.table.displayPeriod'),
      align: 'center',
      className: style.normal,
      cell: (a) => (a.endsOn ? datetimeLocal(a.endsOn).slice(0, 10) : '-'),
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
      cell: (a) => (a.type === AdvertiseType.All ? formatPrice(a.price.amount, a.price.currency, i18n.language) : '-'),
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
      sortValue: (a) => new Date(a.createdAt).getTime(),
      className: style.datetime,
      cell: (a) => formatDatetime(a.createdAt),
    },
  ]

  const button = (
    <ManageHeader count={selectedKeys.size} onModal={handleModal}>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title="Advertise" type="table" isFooter={false} button={button}>
      <ManageTable
        table={{ datas: items, columns, rowKey: (a) => a.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
        deletion={{ open: isModal, loading, onClose: handleModal, onAction: handleDeleteSubmit }}
      />
    </Main>
  )
}
