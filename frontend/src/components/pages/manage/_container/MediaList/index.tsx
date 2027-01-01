import { useTranslation } from 'react-i18next'
import { ApiOut } from 'lib/error'
import { ChannelOut } from 'api/schema/channel'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { MediaOut } from 'api/schema/media/common'
import { EncodeStatus, MediaColumn } from 'utils/constants/enum'
import { useDatetime } from 'components/hooks/useDatetime'
import { useListQuery } from 'components/hooks/useListQuery'
import { useManageMediaFilter } from 'components/hooks/useMediaFilter'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useSelectDelete } from 'components/hooks/useSelectDelete'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import Toggle from 'components/parts/Input/Toggle'
import DataListTable from 'components/widgets/DataListTable'
import style from 'components/widgets/DataListTable/DataListTable.module.scss'
import ListCard from 'components/widgets/ListCard'
import SelectionBar from 'components/widgets/SelectionBar'
import TextLink from 'components/widgets/TextLink'
import ManageEncodeStatus from '../EncodeStatus'
import ManageHeader from '../Header'

type ManageMedia = MediaOut & { thumbnail?: string; encodeStatus?: EncodeStatus }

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
  tabs?: React.ReactNode
  onDelete: (request: BulkDeleteIn) => Promise<ApiOut<SuccessOut>>
}

export default function ManageMediaList<T extends ManageMedia>(props: Props<T>): React.JSX.Element {
  const { title, path, channels, data, page, queryKey, columns, tabs, onDelete } = props
  const { items, total } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { searchProps, sort, handleFilter } = useListQuery()
  const { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete } = useSelectDelete(queryKey, (ulids) => onDelete({ ulids }))
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const filterItems = useManageMediaFilter(channels)

  const handleCreate = () => router.push(`/manage/${path}/create`)

  const base: BaseColumns<T> = {
    thumbnail: {
      key: 'thumbnail',
      header: t('manage.table.thumbnail'),
      className: style.thumbnail,
      cell: (m) => <ExImage src={m.thumbnail} width="96" height="54" />,
    },
    title: {
      key: MediaColumn.Title,
      header: t('manage.table.title'),
      sortable: true,
      className: style.title,
      cell: (m) => (
        <TextLink href={`/manage/${path}/${m.ulid}`}>
          {m.title}
        </TextLink>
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
      key: MediaColumn.ViewCount,
      header: t('manage.table.view'),
      align: 'right',
      sortable: true,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => m.viewCount,
    },
    like: {
      key: MediaColumn.LikeCount,
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => m.likeCount,
    },
    detail: {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (m) =>
        (m.encodeStatus === undefined || m.encodeStatus === EncodeStatus.Upgrading || m.encodeStatus === EncodeStatus.Done) && (
          <ButtonLink href={`/media/${path}/${m.ulid}`} background="row_gray" />
        ),
    },
    publish: {
      key: MediaColumn.IsPublished,
      header: t('manage.table.publish'),
      align: 'center',
      sortable: true,
      className: style.narrow,
      cellClass: style.publish,
      cell: (m) => (
        <div className={style.publish_inner}>
          <Toggle isActive={m.isPublished} disable />
        </div>
      ),
    },
    publishedAt: {
      key: MediaColumn.PublishedAt,
      header: t('manage.table.publishedAt'),
      sortable: true,
      className: style.datetime,
      cell: (m) => formatDatetime(m.publishedAt),
    },
  }

  const button = (
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" size="s" onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title={title} type="table" isFooter={false} tabs={tabs} button={button}>
      <ListCard
        search={searchProps}
        filter={{ items: filterItems, onApply: handleFilter }}
      >
        <DataListTable
          table={{ datas: items, columns: columns(base), rowKey: (m) => m.ulid, sort }}
          selection={{ keys: selectedKeys, onChange: handleSelect }}
          pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
          isPlain
        />
      </ListCard>
      <SelectionBar count={selectedKeys.size} loading={isDeleting} onClear={handleClear} onDelete={handleDelete} />
    </Main>
  )
}
