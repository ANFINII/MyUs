import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getHome } from 'api/internal/media/list'
import { putRelation } from 'api/internal/media/metadata/relation'
import { RelationItemOut } from 'api/schema/media/metadata/relation'
import { Fetch, FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { relationItems } from 'utils/functions/media/common'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import HStack from 'components/parts/Stack/Horizontal'
import style from './Relation.module.scss'
import MediaEditArea from '../EditArea'

const RELATION_PARENT_MAX_COUNT = 10

interface Props {
  mediaType: string
  mediaUlid: string
  createdAt: Date
  parents: RelationItemOut[]
  onSave: (parents: RelationItemOut[]) => void
  onCancel: () => void
}

export default function MediaRelationEdit(props: Props): React.JSX.Element {
  const { mediaType, mediaUlid, createdAt, parents, onSave, onCancel } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isSearching, setIsSearching] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const [editParents, setEditParents] = useState<RelationItemOut[]>([...parents])
  const [candidates, setCandidates] = useState<ReturnType<typeof relationItems>>([])

  const isLimit = editParents.length >= RELATION_PARENT_MAX_COUNT
  const editUlids = new Set(editParents.map((p) => p.ulid))
  const filteredCandidates = candidates.filter((c) => c.ulid !== mediaUlid && !editUlids.has(c.ulid) && toDate(c.createdAt) < toDate(createdAt))

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleAdd = (item: RelationItemOut) => setEditParents([...editParents, item])
  const handleDelete = (ulid: string) => setEditParents(editParents.filter((p) => p.ulid !== ulid))

  const handleSearch = async () => {
    setIsSearching(true)
    const ret = await getHome({ search })
    setIsSearching(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    const data = ret.value
    setCandidates(relationItems(data))
  }

  const handleSave = async () => {
    setIsLoading(true)
    const ret = await putRelation(mediaType, mediaUlid, { parents: editParents.map((p) => ({ mediaType: p.mediaType, ulid: p.ulid })) })
    setIsLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    onSave(editParents)
    handleToast(Fetch.Save, false)
  }

  const candidateItems = filteredCandidates.map((item) => ({
    key: item.ulid,
    label: (
      <>
        <span className={style.media_type}>{item.mediaType}</span>
        {item.title}
      </>
    ),
    onAdd: () => handleAdd(item),
  }))

  const chips = editParents.map((parent) => ({
    key: parent.ulid,
    label: (
      <>
        <span className={style.media_type}>{parent.mediaType}</span>
        <span>{parent.title}</span>
      </>
    ),
    onDelete: () => handleDelete(parent.ulid),
  }))

  const input = (
    <HStack gap="2">
      <Input placeholder={t('media.relation.placeholder')} value={search} onChange={handleInput} className={style.input} />
      <Button size="s" color="blue" name={t('media.relation.search')} loading={isSearching} onClick={handleSearch} />
    </HStack>
  )

  return (
    <MediaEditArea
      input={input}
      candidates={candidateItems}
      chips={chips}
      limitText={t('error.relationLimit')}
      emptyText={t('hashtag.empty')}
      isLimit={isLimit}
      isSearching={isSearching}
      isSaving={isLoading}
      onCancel={onCancel}
      onSave={handleSave}
    />
  )
}
