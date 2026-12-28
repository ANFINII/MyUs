import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSuspenseQuery } from '@tanstack/react-query'
import { ApiOut } from 'lib/error'
import { categoriesQuery } from 'lib/query/options'
import { FilterItem } from 'types/internal/common'
import { ChannelOut } from 'api/schema/channel'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { MediaOut } from 'api/schema/media/common'
import { EncodeStatus } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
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
  filters?: FilterItem[]
  onDelete: (request: BulkDeleteIn) => Promise<ApiOut<SuccessOut>>
}

export default function ManageMediaList<T extends ManageMedia>(props: Props<T>): React.JSX.Element {
  const { title, path, channels, data, page, queryKey, columns, filters = [], onDelete } = props
  const { items, total } = data

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete } = useSelectDelete(queryKey, (ulids) => onDelete({ ulids }))
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const [search, setSearch] = useState<string>(String(router.query.search ?? ''))

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid
  const all = { label: t('filter.all'), value: '' }
  const publishOptions = [all, { label: t('filter.public'), value: 'true' }, { label: t('filter.private'), value: 'false' }]
  const limitOptions = [all, { label: t('mediaDetail.everyone'), value: 'false' }, { label: t('membership.limited'), value: 'true' }]
  const categoryOptions = [all, ...categories.map((c) => ({ label: i18n.language === 'ja' ? c.jpName : c.enName, value: c.ulid }))]

  const filterItems = [
    { key: 'channel', label: t('manage.table.channel'), value: channelUlid, options: channelOptions },
    { key: 'published', label: t('filter.publishStatus'), value: String(router.query.published ?? ''), options: publishOptions },
    { key: 'limited', label: t('filter.publishScope'), value: String(router.query.limited ?? ''), options: limitOptions },
    { key: 'category', label: t('manage.form.category'), value: String(router.query.category ?? ''), options: categoryOptions },
    ...filters,
  ]

  const handleCreate = () => router.push(`/manage/${path}/create`)
  const handleSearchText = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSearch = () => router.push({ pathname: router.pathname, query: { ...router.query, search: search || undefined, page: 1 } })

  const handleFilter = (values: Record<string, string>) => {
    const selected = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value || undefined]))
    router.push({ pathname: router.pathname, query: { ...router.query, ...selected, page: 1, video: undefined } })
  }

  const base: BaseColumns<T> = {
    thumbnail: {
      key: 'thumbnail',
      header: t('manage.table.thumbnail'),
      className: style.thumbnail,
      cell: (m) => <ExImage src={m.thumbnail} width="96" height="54" />,
    },
    title: {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (m) => m.title,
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
      key: 'viewCount',
      header: t('manage.table.view'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.viewCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => m.viewCount,
    },
    like: {
      key: 'likeCount',
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.likeCount,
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
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" size="s" onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title={title} type="table" isFooter={false} button={button}>
      <ListCard
        search={{ value: search, placeholder: t('filter.searchTitle'), onChange: handleSearchText, onSearch: handleSearch }}
        filter={{ items: filterItems, onApply: handleFilter }}
      >
        <DataListTable
          table={{ datas: items, columns: columns(base), rowKey: (m) => m.ulid }}
          selection={{ keys: selectedKeys, onChange: handleSelect }}
          pagination={{ current: currentPage, total: totalPages, onChange: handlePage }}
          isPlain
        />
      </ListCard>
      <SelectionBar count={selectedKeys.size} loading={isDeleting} onClear={handleClear} onDelete={handleDelete} />
    </Main>
  )
}
