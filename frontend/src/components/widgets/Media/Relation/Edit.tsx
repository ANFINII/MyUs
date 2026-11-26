import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { RelationItem } from 'types/internal/relation'
import { putManageRelation } from 'api/internal/manage/relation'
import { getHome } from 'api/internal/media/list'
import { Fetch, FetchError } from 'utils/constants/enum'
import { relationItems } from 'utils/functions/media/common'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import Input from 'components/parts/Input'
import Spinner from 'components/parts/Spinner'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './Relation.module.scss'

const RELATION_PARENT_MAX_COUNT = 10

interface Props {
  mediaType: string
  mediaUlid: string
  parents: RelationItem[]
  onSave: (parents: RelationItem[]) => void
  onCancel: () => void
}

export default function MediaRelationEdit(props: Props): React.JSX.Element {
  const { mediaType, mediaUlid, parents, onSave, onCancel } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [isSearching, setIsSearching] = useState<boolean>(false)
  const [search, setSearch] = useState<string>('')
  const [editParents, setEditParents] = useState<RelationItem[]>([...parents])
  const [candidates, setCandidates] = useState<RelationItem[]>([])

  const isLimit = editParents.length >= RELATION_PARENT_MAX_COUNT
  const editUlids = new Set(editParents.map((p) => p.ulid))
  const filteredCandidates = candidates.filter((c) => c.ulid !== mediaUlid && !editUlids.has(c.ulid))

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleAdd = (item: RelationItem) => setEditParents([...editParents, item])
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
    const ret = await putManageRelation(mediaType, mediaUlid, { parents: editParents.map((p) => ({ mediaType: p.mediaType, ulid: p.ulid })) })
    setIsLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    onSave(editParents)
    handleToast(Fetch.Save, false)
  }

  return (
    <VStack gap="2" className={style.edit_area}>
      <HStack gap="2">
        <Input placeholder={t('media.relation.placeholder')} value={search} onChange={handleInput} className={style.input} />
        <Button size="s" color="blue" name={t('media.relation.search')} loading={isSearching} onClick={handleSearch} />
      </HStack>
      <VStack gap="1" className={style.candidate_list}>
        {isLimit ? (
          <span className={style.empty}>{t('error.relationLimit')}</span>
        ) : isSearching ? (
          <HStack justify="center" className={style.loading}>
            <Spinner color="gray" size="s" />
          </HStack>
        ) : filteredCandidates.length > 0 ? (
          filteredCandidates.map((item) => (
            <HStack key={item.ulid} gap="2" justify="between" className={style.candidate_row}>
              <span className={style.candidate_name}>
                <span className={style.media_type}>{item.mediaType}</span>
                {item.title}
              </span>
              <Button size="s" color="blue" name={t('action.add')} onClick={() => handleAdd(item)} />
            </HStack>
          ))
        ) : (
          <span className={style.empty}>{t('media.relation.empty')}</span>
        )}
      </VStack>
      <HStack gap="4" wrap>
        {editParents.map((parent) => (
          <span key={parent.ulid} className={style.edit_chip}>
            <span className={style.media_type}>{parent.mediaType}</span>
            <span>{parent.title}</span>
            <ButtonClose title={t('action.delete')} size="xs" onClick={() => handleDelete(parent.ulid)} />
          </span>
        ))}
      </HStack>
      <HStack gap="2" className={style.edit_actions}>
        <Button size="s" name={t('action.cancel')} disabled={isLoading} onClick={onCancel} />
        <Button size="s" color="green" name={t('action.save')} loading={isLoading} onClick={handleSave} />
      </HStack>
    </VStack>
  )
}
