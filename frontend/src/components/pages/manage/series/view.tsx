import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Channel } from 'types/internal/channel'
import { Option } from 'types/internal/common'
import { Series, SeriesList } from 'types/internal/series'
import { deleteManageSeries, postManageSeries } from 'api/internal/manage/series'
import { FetchError, MediaType } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import { Column } from 'components/parts/DataTable'
import IconArrow from 'components/parts/Icon/Arrow'
import Input from 'components/parts/Input'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import Modal from 'components/parts/Modal'
import style from '../Media.module.scss'
import ManageHeader from '../_container/Header'
import ManageTable from '../_container/Table'

const mediaTypeOptions: Option[] = Object.values(MediaType).map((type) => ({ label: type, value: type }))

interface Props {
  channels: Channel[]
  data: SeriesList
  channel: string
}

export default function ManageSeriesList(props: Props): React.JSX.Element {
  const { channels, data, channel } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatDatetime } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isDeleteModal, setIsDeleteModal] = useState<boolean>(false)
  const [mediaType, setMediaType] = useState<MediaType>(MediaType.Video)
  const [title, setTitle] = useState<string>('')
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))

  const handleModal = () => setIsModal(!isModal)
  const handleDeleteModal = () => setIsDeleteModal(!isDeleteModal)
  const handleEdit = (ulid: string) => router.push(`/manage/series/${ulid}`)
  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => router.push({ pathname: router.pathname, query: { channel: e.target.value } })
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => setMediaType(Object.values(MediaType).find((type) => type === e.target.value) ?? MediaType.Video)
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postManageSeries({ channelUlid: channel, mediaType, title })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    router.push(`/manage/series/${ret.value.ulid}`)
  }

  const handleDeleteSubmit = async () => {
    const ulids = Array.from(selectedKeys)
    if (ulids.length === 0) return

    handleLoading(true)
    const rets = await Promise.all(ulids.map((ulid) => deleteManageSeries(ulid)))
    handleLoading(false)
    const ret = rets.find((r) => r.isErr())
    if (ret?.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    setSelectedKeys(new Set())
    handleDeleteModal()
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageSeriesAll })
  }

  const columns: Column<Series>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (s) => s.title,
      className: style.title,
      cell: (s) => (
        <a className={style.title_link} onClick={() => handleEdit(s.ulid)}>
          {s.title}
        </a>
      ),
    },
    {
      key: 'mediaType',
      header: t('manage.series.mediaType'),
      sortable: true,
      sortValue: (s) => s.mediaType,
      className: style.normal,
      cell: (s) => s.mediaType,
    },
    {
      key: 'count',
      header: t('manage.series.count'),
      align: 'right',
      sortable: true,
      sortValue: (s) => s.count,
      className: style.normal,
      cellClass: style.number,
      cell: (s) => s.count,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: style.narrow,
      cellClass: style.detail,
      cell: (s) => (
        <Link href={`/userpage/series/${s.ulid}`} className={style.detail_link}>
          <IconArrow size="16" type="external" />
        </Link>
      ),
    },
    {
      key: 'updatedAt',
      header: t('manage.table.updatedAt'),
      sortable: true,
      sortValue: (s) => toDate(s.updatedAt).getTime(),
      className: style.datetime,
      cell: (s) => formatDatetime(s.updatedAt),
    },
  ]

  const button = (
    <ManageHeader count={selectedKeys.size} ulid={channel} options={channelOptions} onModal={handleDeleteModal} onChange={handleChannel}>
      <Button color="green" size="s" name={t('manage.button.new')} onClick={handleModal} />
    </ManageHeader>
  )

  return (
    <Main title="Series" type="table" isFooter={false} button={button}>
      <ManageTable
        table={{ datas: data.items, columns, rowKey: (s) => s.ulid }}
        selection={{ keys: selectedKeys, onChange: setSelectedKeys }}
        deletion={{ open: isDeleteModal, loading, onClose: handleDeleteModal, onAction: handleDeleteSubmit }}
      />
      <Modal
        open={isModal}
        onClose={handleModal}
        title={t('manage.button.new')}
        size="s"
        actions={[
          { name: t('action.cancel'), color: 'white', disabled: loading, onClick: handleModal },
          { name: t('manage.button.create'), color: 'blue', loading, disabled: title.trim() === '', onClick: handleCreate },
        ]}
      >
        <div className={style.form}>
          <SelectBox label={t('manage.series.mediaType')} value={mediaType} options={mediaTypeOptions} onChange={handleMediaType} />
          <Input label={t('manage.form.title')} value={title} maxLength={100} onChange={handleTitle} />
        </div>
      </Modal>
    </Main>
  )
}
