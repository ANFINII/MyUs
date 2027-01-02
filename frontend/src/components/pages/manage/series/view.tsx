import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Result } from 'neverthrow'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { Option } from 'types/internal/common'
import { deleteSeries, postSeries } from 'api/internal/media/collection/series'
import { ChannelOut } from 'api/schema/channel'
import { SeriesOut, SeriesListOut } from 'api/schema/media/collection/series'
import { FetchError, MediaType } from 'utils/constants/enum'
import { selectFilter } from 'utils/functions/common'
import { toDate } from 'utils/functions/datetime'
import { useDatetime } from 'components/hooks/useDatetime'
import { useListQuery } from 'components/hooks/useListQuery'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useSelectDelete } from 'components/hooks/useSelectDelete'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ButtonLink from 'components/parts/Button/Link'
import { Column } from 'components/parts/DataTable'
import Input from 'components/parts/Input'
import Select from 'components/parts/Input/Select'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import DataListTable from 'components/widgets/DataListTable'
import table from 'components/widgets/DataListTable/DataListTable.module.scss'
import ListCard from 'components/widgets/ListCard'
import SelectionBar from 'components/widgets/SelectionBar'
import TextLink from 'components/widgets/TextLink'
import ManageHeader from '../_container/Header'

const mediaTypeOptions: Option[] = Object.values(MediaType).map((type) => ({ label: type, value: type }))

interface Props {
  channels: ChannelOut[]
  data: SeriesListOut
  channel: string
}

export default function ManageSeriesList(props: Props): React.JSX.Element {
  const { channels, data, channel } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { formatDatetime } = useDatetime()
  const { handleFilter: handleQueryFilter } = useListQuery()
  const { isDeleting, selectedKeys, handleSelect, handleClear, handleDelete } = useSelectDelete(queryKeys.manageSeriesAll, async (ulids) => Result.combine(await Promise.all(ulids.map((ulid) => deleteSeries(ulid)))))
  const [isModal, setIsModal] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const [channelUlid, setChannelUlid] = useState<string>('')
  const [mediaType, setMediaType] = useState<MediaType>(MediaType.Video)
  const [title, setTitle] = useState<string>('')

  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
  const type = Object.values(MediaType).find((value) => value === router.query.type)

  const filterItems = [
    selectFilter(t, 'channel', t('manage.table.channel'), channel, channelOptions),
    selectFilter(t, 'type', t('manage.series.mediaType'), type, mediaTypeOptions),
  ]

  const items = data.items.filter((s) => (type === undefined || s.mediaType === type) && s.title.toLowerCase().includes(search.toLowerCase()))

  const handleModal = () => {
    setChannelUlid(channel || channels.find((c) => c.isDefault)!.ulid)
    setIsModal(!isModal)
  }

  const handleChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)
  const handleMediaType = (e: ChangeEvent<HTMLSelectElement>) => setMediaType(Object.values(MediaType).find((type) => type === e.target.value) ?? MediaType.Video)
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value)
    handleClear()
  }

  const handleFilter = (values: Record<string, string>) => {
    handleQueryFilter(values)
    handleClear()
  }

  const handleCreate = async () => {
    handleLoading(true)
    const ret = await postSeries({ channelUlid, mediaType, title })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    router.push(`/manage/series/${ret.value.ulid}`)
  }

  const columns: Column<SeriesOut>[] = [
    {
      key: 'title',
      header: t('manage.table.title'),
      sortable: true,
      sortValue: (s) => s.title,
      className: table.title,
      cell: (s) => (
        <TextLink href={`/manage/series/${s.ulid}`}>
          {s.title}
        </TextLink>
      ),
    },
    {
      key: 'mediaType',
      header: t('manage.series.mediaType'),
      sortable: true,
      sortValue: (s) => s.mediaType,
      className: table.normal,
      cell: (s) => s.mediaType,
    },
    {
      key: 'count',
      header: t('manage.series.count'),
      align: 'right',
      sortable: true,
      sortValue: (s) => s.count,
      className: table.normal,
      cellClass: table.number,
      cell: (s) => s.count,
    },
    {
      key: 'detail',
      header: t('manage.table.detail'),
      align: 'center',
      className: table.narrow,
      cellClass: table.detail,
      cell: (s) => (
        <ButtonLink href={`/userpage/series/${s.ulid}`} background="row_gray" />
      ),
    },
    {
      key: 'updatedAt',
      header: t('manage.table.updatedAt'),
      sortable: true,
      sortValue: (s) => toDate(s.updatedAt).getTime(),
      className: table.datetime,
      cell: (s) => formatDatetime(s.updatedAt),
    },
  ]

  const button = (
    <ManageHeader>
      <Button name={t('manage.button.new')} color="green" size="s" onClick={handleModal} />
    </ManageHeader>
  )

  return (
    <Main title="Series" type="table" isFooter={false} button={button}>
      <ListCard search={{ value: search, placeholder: t('filter.searchTitle'), onChange: handleSearch }} filter={{ items: filterItems, onApply: handleFilter }}>
        <DataListTable table={{ datas: items, columns, rowKey: (s) => s.ulid }} selection={{ keys: selectedKeys, onChange: handleSelect }} isPlain />
      </ListCard>
      <SelectionBar count={selectedKeys.size} loading={isDeleting} onClear={handleClear} onDelete={handleDelete} />
      <Modal
        open={isModal}
        onClose={handleModal}
        title={t('manage.button.new')}
        actions={[
          { name: t('action.create'), color: 'blue', loading, disabled: title.trim() === '', onClick: handleCreate },
          { name: t('action.cancel'), color: 'white', disabled: loading, onClick: handleModal },
        ]}
        size="s"
      >
        <VStack gap="6">
          <Select label={t('manage.form.channel')} value={channelUlid} options={channelOptions} full onChange={handleChannel} />
          <Select label={t('manage.series.mediaType')} value={mediaType} options={mediaTypeOptions} full onChange={handleMediaType} />
          <Input label={t('manage.form.title')} value={title} maxLength={100} onChange={handleTitle} />
        </VStack>
      </Modal>
    </Main>
  )
}
