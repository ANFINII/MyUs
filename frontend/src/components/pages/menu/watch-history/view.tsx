import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { deleteWatchHistory } from 'api/internal/media/common'
import { WatchHistoryIn, WatchHistoryListOut, WatchHistoryOut } from 'api/schema/watchHistory'
import { Fetch, FetchError, MediaType } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { usePagination } from 'components/hooks/usePagination'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import DataTable, { Column } from 'components/parts/DataTable'
import ExImage from 'components/parts/ExImage'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import Pagination from 'components/parts/Pagination'
import DeleteModal from 'components/widgets/Modal/Delete'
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
  const [isModal, setIsModal] = useState<boolean>(false)

  const mediaTypeOptions = [{ label: t('manage.analytics.all'), value: '' }, ...Object.values(MediaType).map((type) => ({ label: type, value: type }))]

  const handleModal = () => setIsModal(!isModal)

  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedKeys(new Set())
    router.push({ pathname: router.pathname, query: { ...router.query, mediaType: e.target.value || undefined, page: undefined } })
  }

  const handleChangePage = (page: number) => {
    setSelectedKeys(new Set())
    handlePage(page)
  }

  const handleDelete = async () => {
    const ids = Array.from(selectedKeys).map(Number)
    handleLoading(true)
    const ret = await deleteWatchHistory({ ids })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: ['watchHistory'] })
    setSelectedKeys(new Set())
    setIsModal(false)
    handleToast(Fetch.Delete, false)
    if (ids.length === items.length && currentPage > 1) handlePage(currentPage - 1)
  }

  const columns: Column<WatchHistoryOut>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      className: style.title,
      cell: (w) => (
        <div className={style.work}>
          <div className={style.thumbnail}>{w.image && <ExImage src={w.image} width="96" height="54" />}</div>
          <Link href={`/media/${mediaPathMap[w.mediaType]}/${w.ulid}`} className={style.title_link}>
            {w.title}
          </Link>
        </div>
      ),
    },
    { key: 'type', header: t('manage.table.type'), className: style.type, cell: (w) => w.mediaType },
    { key: 'channel', header: t('watchHistory.channel'), className: style.channel, cell: (w) => w.channelName },
    { key: 'watchedAt', header: t('watchHistory.watchedAt'), className: style.datetime, cell: (w) => formatDatetime(w.watchedAt) },
  ]

  const button = (
    <div className={style.header}>
      {selectedKeys.size > 0 && (
        <>
          <span className={style.count}>{t('manage.header.selected', { count: selectedKeys.size })}</span>
          <Button color="red" size="s" name={t('manage.header.delete')} onClick={handleModal} />
        </>
      )}
      <SelectBox value={params.mediaType ?? ''} options={mediaTypeOptions} className={style.select_box} size="s" onChange={handleMediaType} />
    </div>
  )

  return (
    <Main title="Watch History" type="table" isFooter={false} button={button}>
      <DataTable
        datas={items}
        columns={columns}
        rowKey={(w) => String(w.id)}
        selectable
        selectedKeys={selectedKeys}
        onSelection={setSelectedKeys}
        footer={<Pagination currentPage={currentPage} totalPages={totalPages} margin="mv_16" onChange={handleChangePage} />}
      />
      <DeleteModal
        open={isModal}
        title={t('manage.deleteModal.title', { name: t('manage.header.delete') })}
        content={t('manage.deleteModal.content', { count: selectedKeys.size, name: t('manage.header.delete') })}
        actionName={t('manage.header.delete')}
        loading={loading}
        onClose={handleModal}
        onAction={handleDelete}
      />
    </Main>
  )
}
