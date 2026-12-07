import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ApiOut, errorMessage } from 'lib/error'
import { ChannelOut } from 'api/schema/channel'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { MediaOut } from 'api/schema/media/common'
import { EncodeStatus, FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import Toggle from 'components/parts/Input/Toggle'
import Link from 'components/parts/Link'
import SelectionBar from 'components/widgets/SelectionBar'
import ManageEncodeStatus from '../EncodeStatus'
import ManageHeader from '../Header'
import ManageTable from '../Table'
import style from '../../Media.module.scss'

type ManageMedia = MediaOut & { image?: string; encodeStatus?: EncodeStatus }

export interface BaseColumns<T> {
  thumbnail: Column<T>
  title: Column<T>
  content: Column<T>
  encodeStatus: Column<T>
  view: Column<T>
  like: Column<T>
  detail: Column<T>
  publish: Column<T>
  publishedAt: Column<T>
}

interface Props<T extends ManageMedia> {
  title: string
  path: string
  channels: ChannelOut[]
  data: {
    items: T[]
    total: number
  }
  page: number
  queryKey: readonly string[]
  columns: (base: BaseColumns<T>) => Column<T>[]
  onDelete: (request: BulkDeleteIn) => Promise<ApiOut<SuccessOut>>
}

export default function ManageMediaList<T extends ManageMedia>(props: Props<T>): React.JSX.Element {
  const { title, path, channels, data, page, queryKey, columns, onDelete } = props
  const { items, total } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const handleEdit = (item: T) => router.push(`/manage/${path}/${item.ulid}`)

  const handleCreate = () => router.push(`/manage/${path}/create`)
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => {
    router.push({ pathname: router.pathname, query: { ...router.query, channel: e.target.value, page: 1 } })
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return false

    handleLoading(true)
    const ret = await onDelete({ ulids })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey })
    setSelectedKeys(new Set())
    handleLoading(false)
    return true
  }

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid

  const base: BaseColumns<T> = {
    thumbnail: {
      key: 'thumbnail',
      header: t('manage.table.thumbnail'),
      className: style.thumbnail,
      cell: (m) => <ExImage src={m.image} width="96" height="54" />,
    },
    title: {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (m) => m.title,
      className: style.title,
      cell: (m) => (
        <a className={style.title_link} onClick={() => handleEdit(m)}>
          {m.title}
        </a>
      ),
    },
    content: {
      key: 'content',
      header: t('manage.table.content'),
      className: style.content,
      cell: (m) => m.content,
    },
    encodeStatus: {
      key: 'encodeStatus',
      header: t('manage.table.encodeStatus'),
      className: style.normal,
      cell: (m) => m.encodeStatus && <ManageEncodeStatus status={m.encodeStatus} />,
    },
    view: {
      key: 'viewCount',
      header: t('manage.table.view'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.viewCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => <span className={cx(m.viewCount === 0 && style.zero)}>{m.viewCount}</span>,
    },
    like: {
      key: 'likeCount',
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.likeCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => <span className={cx(m.likeCount === 0 && style.zero)}>{m.likeCount}</span>,
    },
    detail: {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (m) =>
        (m.encodeStatus === undefined || m.encodeStatus === EncodeStatus.Upgrading || m.encodeStatus === EncodeStatus.Done) && (
          <Link href={`/media/${path}/${m.ulid}`} className={style.detail_link}>
            <IconArrow size="16" type="external" />
          </Link>
        ),
    },
    publish: {
      key: 'isPublished',
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      sortValue: (m) => (m.isPublished ? 1 : 0),
      className: style.narrow,
      cellClass: style.publish,
      cell: (m) => (
        <div className={style.publish_inner}>
          <Toggle isActive={m.isPublished} disable />
        </div>
      ),
    },
    publishedAt: {
      key: 'publishedAt',
      header: t('manage.table.publishedAt'),
      sortable: true,
      sortValue: (m) => toDate(m.publishedAt).getTime(),
      className: style.datetime,
      cell: (m) => formatDatetime(m.publishedAt),
    },
  }

  const button = (
    <ManageHeader ulid={channelUlid} options={channelOptions} onChange={handleChannel}>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title={title} type="table" isFooter={false} button={button}>
      <ManageTable
        table={{ datas: items, columns: columns(base), rowKey: (m) => m.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
      />
      <SelectionBar count={selectedKeys.size} loading={loading} onClear={() => setSelectedKeys(new Set())} onDelete={handleDeleteSubmit} />
    </Main>
  )
}
