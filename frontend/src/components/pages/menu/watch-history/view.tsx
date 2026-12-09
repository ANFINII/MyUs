import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { deleteWatchHistory } from 'api/internal/media/common'
import { WatchHistoryIn, WatchHistoryListOut, WatchHistoryOut } from 'api/schema/media/collection/watchHistory'
import { Fetch, FetchError, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import SelectionBar from 'components/widgets/SelectionBar'
import style from './WatchHistory.module.scss'

interface Props {
  data: WatchHistoryListOut
  params: WatchHistoryIn & { page: number }
}

export default function WatchHistory(props: Props): React.JSX.Element {
  const { data, params } = props
  const { items, total } = data

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { currentPage, totalPages, handlePage } = usePagination(total, params.page)
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]

  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedKeys(new Set())
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined, page: undefined } })
  }

  const handleChangePage = (page: number) => {
    setSelectedKeys(new Set())
    handlePage(page)
  }

  const handleClear = () => setSelectedKeys(new Set())

  const handleDelete = async () => {
    const ids = Array.from(selectedKeys).map(Number)
    handleLoading(true)
    const ret = await deleteWatchHistory({ ids })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return false
    }
    await queryClient.invalidateQueries({ queryKey: ['watchHistory'] })
    setSelectedKeys(new Set())
    handleToast(Fetch.Delete, false)
    if (ids.length === items.length && currentPage > 1) handlePage(currentPage - 1)
    return true
  }

  const columns: Column<WatchHistoryOut>[] = [
    { key: 'thumbnail', header: t('manage.table.thumbnail'), className: table.thumbnail, cell: (w) => <ExImage src={w.thumbnail} width="96" height="54" /> },
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (w) => w.title,
      className: table.title,
      cell: (w) => (
        <Link href={`/media/${mediaPathMap[w.mediaType]}/${w.ulid}`} className={table.title_link}>
          {w.title}
        </Link>
      ),
    },
    { key: 'type', header: t('manage.table.type'), className: table.normal, cell: (w) => w.mediaType },
    { key: 'channel', header: t('watchHistory.channel'), className: table.normal, cell: (w) => w.channelName },
    { key: 'watchedAt', header: t('watchHistory.watchedAt'), className: table.datetime, cell: (w) => formatDatetime(w.watchedAt) },
  ]

  const button = (
    <div className={style.header}>
      <SelectBox value={params.mediaType ?? ''} options={mediaTypeOptions} className={style.select_box} size="s" onChange={handleMediaType} />
    </div>
  )

  return (
    <Main title="Watch History" type="table" isFooter={false} button={button}>
      <DataListTable
        table={{ datas: items, columns, rowKey: (w) => String(w.id) }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        pagination={{ current: currentPage, total: totalPages, onChange: handleChangePage }}
      />
      <SelectionBar count={selectedKeys.size} loading={loading} onClear={handleClear} onDelete={handleDelete} />
    </Main>
  )
}
