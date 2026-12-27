import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putSeries } from 'api/internal/media/collection/series'
import { SeriesDetailOut, SeriesItemOut } from 'api/schema/media/collection/series'
import { Fetch, FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDatetime } from 'components/hooks/useDatetime'
import { useDragSort } from 'components/hooks/useDragSort'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import ButtonMove from 'components/parts/Button/Move'
import ButtonTrash from 'components/parts/Button/Trash'
import ExImage from 'components/parts/ExImage'
import IconGrip from 'components/parts/Icon/Grip'
import IconLayers from 'components/parts/Icon/Layers'
import Input from 'components/parts/Input'
import Select from 'components/parts/Input/Select'
import HStack from 'components/parts/Stack/Horizontal'
import Empty from 'components/widgets/Status/Empty'
import style from './Edit.module.scss'

interface Props {
  data: SeriesDetailOut
}

export default function ManageSeriesEdit(props: Props): React.JSX.Element {
  const { data } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { formatNumericDate } = useDatetime()
  const { loading, handleLoading } = useLoading()
  const [title, setTitle] = useState<string>(data.title)
  const [search, setSearch] = useState<string>('')
  const [selectedUlid, setSelectedUlid] = useState<string>('')
  const [items, setItems] = useState<SeriesItemOut[]>(data.items)
  const [candidates, setCandidates] = useState<SeriesItemOut[]>(data.candidates)
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(items, setItems)

  const mediaTypeOptions = [{ label: data.mediaType, value: data.mediaType }]
  const filtered = candidates.filter((c) => c.title.toLowerCase().includes(search.trim().toLowerCase()))
  const selected = filtered.find((c) => c.ulid === selectedUlid) ?? filtered[0]
  const thumbnailImage = items[0]?.thumbnail ?? ''
  const candidateOptions = filtered.map((c) => ({ label: c.title, value: c.ulid }))

  const handleBack = () => router.push({ pathname: '/manage/series', query: { channel: data.channel.ulid } })
  const handleTitle = (e: ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)
  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSelect = (e: ChangeEvent<HTMLSelectElement>) => setSelectedUlid(e.target.value)

  const handleAdd = () => {
    if (!selected) return
    setItems([...items, selected])
    setCandidates(candidates.filter((c) => c.ulid !== selected.ulid))
    setSelectedUlid('')
  }

  const handleMove = (index: number, diff: number) => {
    const target = items[index]
    const other = items[index + diff]
    if (!target || !other) return
    setItems(items.map((item, i) => (i === index ? other : i === index + diff ? target : item)))
  }

  const handleRemove = (index: number) => {
    const item = items[index]
    if (!item) return
    setItems(items.filter((_, i) => i !== index))
    setCandidates([...candidates, item])
  }

  const handleSave = async () => {
    handleLoading(true)
    const ret = await putSeries(data.ulid, { title, mediaUlids: items.map((item) => item.ulid) })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageSeriesAll })
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" disabled={title.trim() === ''} loading={loading} onClick={handleSave} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Series" type="table" size="l" isFooter={false} button={button}>
      <section className={style.header}>
        <div className={style.thumbnail_box}>{thumbnailImage ? <ExImage src={thumbnailImage} className={style.thumbnail} /> : <IconLayers size="48" className={style.icon} />}</div>
        <form className={style.form}>
          <Input label={t('manage.form.title')} value={title} maxLength={100} required onChange={handleTitle} />
          <Select label={t('manage.series.mediaType')} value={data.mediaType} options={mediaTypeOptions} full disabled />
          <div className={style.add}>
            <Input label={t('manage.series.candidate')} value={search} placeholder={t('manage.series.search')} className={style.add_select} onChange={handleSearch} />
            <Select value={selected?.ulid ?? ''} options={candidateOptions} full onChange={handleSelect} />
            <Button name={t('action.add')} color="blue" size="s" disabled={!selected} onClick={handleAdd} />
          </div>
        </form>
      </section>

      {items.length > 0 ? (
        <ul className={style.list}>
          {items.map((item, index) => (
            <li key={item.ulid} className={cx(style.item, dragIndex === index && style.dragging, dragOverIndex === index && style.drag_over)} {...dragItem(index)}>
              <IconGrip size="14" className={style.grip} />
              <span className={style.index}>{index + 1}</span>
              <ExImage src={item.thumbnail} className={style.item_thumbnail} />
              <div className={style.item_text}>
                <div className={style.item_title}>{item.title}</div>
                <div className={style.item_date}>{formatNumericDate(item.publishedAt)}</div>
              </div>
              {!item.isPublished && <Badge label={t('manage.series.private')} color="gray" />}
              <ButtonMove title={t('action.up')} type="up" size="l" background="blue" disabled={index === 0} onClick={() => handleMove(index, -1)} />
              <ButtonMove title={t('action.down')} type="down" size="l" background="blue" disabled={index === items.length - 1} onClick={() => handleMove(index, 1)} />
              <ButtonTrash title={t('action.delete')} size="l" background="blue" onClick={() => handleRemove(index)} />
            </li>
          ))}
        </ul>
      ) : (
        <Empty content={t('manage.series.empty')} />
      )}
    </Main>
  )
}
