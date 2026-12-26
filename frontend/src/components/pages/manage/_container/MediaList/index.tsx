import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiOut } from 'lib/error'
import { FilterItem } from 'types/internal/common'
import { ChannelOut } from 'api/schema/channel'
import { BulkDeleteIn, SuccessOut } from 'api/schema/common'
import { MediaOut } from 'api/schema/media/common'
import { EncodeStatus } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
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
import IconEye from 'components/parts/Icon/Eye'
import IconHeart from 'components/parts/Icon/Heart'
import DataListTable from 'components/widgets/DataListTable'
import style from 'components/widgets/DataListTable/DataListTable.module.scss'
import ListCard from 'components/widgets/ListCard'
import SelectionBar from 'components/widgets/SelectionBar'
import TextLink from 'components/widgets/TextLink'
import mediaStyle from './MediaList.module.scss'
import ManageEncodeStatus from '../EncodeStatus'
import ManageHeader from '../Header'

type ManageMedia = MediaOut & { thumbnail?: string; encodeStatus?: EncodeStatus }

export interface BaseColumns<T> {
  work: Column<T>
  view: Column<T>
  like: Column<T>
  detail: Column<T>
  publish: Column<T>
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
  isSquare?: boolean
  onDelete: (request: BulkDeleteIn) => Promise<ApiOut<SuccessOut>>
}

export default function ManageMediaList<T extends ManageMedia>(props: Props<T>): React.JSX.Element {
  const { title, path, channels, data, page, queryKey, columns, filters = [], isSquare, onDelete } = props
  const { items, total } = data

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete } = useSelectDelete(queryKey, (ulids) => onDelete({ ulids }))
  const { currentPage, totalPages, handlePage } = usePagination(total, page)
  const [search, setSearch] = useState<string>(String(router.query.search ?? ''))

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const channelUlid = String(router.query.channel ?? '') || channels[0]!.ulid
  const filterItems = [...filters, { key: 'channel', label: t('manage.table.channel'), value: channelUlid, options: channelOptions }]

  const handleCreate = () => router.push(`/manage/${path}/create`)
  const handleSearchText = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSearch = () => router.push({ pathname: router.pathname, query: { ...router.query, search: search || undefined, page: 1 } })
  const handleFilter = (values: Record<string, string>) => router.push({ pathname: router.pathname, query: { ...router.query, ...values, page: 1, video: undefined } })

  const base: BaseColumns<T> = {
    work: {
      key: 'title',
      header: t('manage.table.work'),
      sortable: true,
      sortValue: (m) => m.title,
      className: mediaStyle.work,
      cell: (m) => (
        <div className={mediaStyle.media}>
          {isSquare ? (
            <ExImage src={m.thumbnail || m.channel.avatar} width="72" height="72" className={mediaStyle.square} />
          ) : (
            <ExImage src={m.thumbnail} width="128" height="72" className={mediaStyle.thumbnail} />
          )}
          <div className={mediaStyle.text}>
            <TextLink href={`/manage/${path}/${m.ulid}`}>{m.title}</TextLink>
            <p>{m.content}</p>
          </div>
        </div>
      ),
    },
    view: {
      key: 'viewCount',
      header: t('manage.table.view'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.viewCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => (
        <span className={mediaStyle.count}>
          <IconEye size="14" />
          {m.viewCount.toLocaleString(i18n.language)}
        </span>
      ),
    },
    like: {
      key: 'likeCount',
      header: t('manage.table.like'),
      align: 'right',
      sortable: true,
      sortValue: (m) => m.likeCount,
      className: style.normal,
      cellClass: style.number,
      cell: (m) => (
        <span className={mediaStyle.count}>
          <IconHeart size="13" type="off" />
          {m.likeCount.toLocaleString(i18n.language)}
        </span>
      ),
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
      key: 'publishedAt',
      header: t('manage.table.publish'),
      sortable: true,
      sortValue: (m) => toDate(m.publishedAt).getTime(),
      className: style.datetime,
      cell: (m) => (
        <>
          <div className={mediaStyle.state}>
            <span className={cx(mediaStyle.dot, m.isPublished && mediaStyle.on)}>{m.isPublished ? t('manage.table.publish') : t('manage.table.private')}</span>
            {m.encodeStatus && m.encodeStatus !== EncodeStatus.Done && <ManageEncodeStatus status={m.encodeStatus} />}
          </div>
          <span className={mediaStyle.date}>{formatDatetime(m.publishedAt)}</span>
        </>
      ),
    },
  }

  const button = (
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" onClick={handleCreate} />
    </ManageHeader>
  )

  return (
    <Main title={title} type="table" isFooter={false} isGray button={button}>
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
