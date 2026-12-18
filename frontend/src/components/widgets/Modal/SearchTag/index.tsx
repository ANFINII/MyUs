import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { putSearchTags } from 'api/internal/user'
import { SearchTagOut } from 'api/schema/user'
import { FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useDragSort } from 'components/hooks/useDragSort'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import ButtonTrash from 'components/parts/Button/Trash'
import IconArrow from 'components/parts/Icon/Arrow'
import IconGrip from 'components/parts/Icon/Grip'
import Input from 'components/parts/Input'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import style from './SearchTag.module.scss'

interface Props {
  open: boolean
  tags: SearchTagOut[]
  onClose: () => void
  onUpdate: (tags: SearchTagOut[]) => void
}

export default function SearchTagModal(props: Props): React.JSX.Element {
  const { open, tags, onClose, onUpdate } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [input, setInput] = useState<string>('')
  const [editTags, setEditTags] = useState<SearchTagOut[]>(tags)
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(editTags, setEditTags)

  const keyword = input.trim().toLowerCase()
  const items = editTags.map((tag, index) => ({ tag, index })).filter((item) => item.tag.name.toLowerCase().includes(keyword))
  const isChanged = editTags.length !== tags.length || editTags.some((tag, i) => tag.name !== tags[i]?.name)

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setInput(e.target.value)
  const handleDelete = (index: number) => setEditTags(editTags.filter((_, i) => i !== index))

  const handleMove = (index: number, diff: number) => {
    const target = editTags[index]
    const other = editTags[index + diff]
    if (!target || !other) return
    setEditTags(editTags.map((tag, i) => (i === index ? other : i === index + diff ? target : tag)))
  }

  const handleAdd = () => {
    const name = input.trim()
    if (name === '') return
    if (editTags.some((tag) => tag.name === name)) return
    setEditTags([...editTags, { name, sequence: editTags.length + 1 }])
    setInput('')
  }

  const handleSave = async () => {
    if (loading) return
    const newTags = editTags.map((tag, i) => ({ sequence: i + 1, name: tag.name }))
    handleLoading(true)
    const ret = await putSearchTags(newTags)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    onUpdate(newTags)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('searchTag.title')}
      actions={[
        { name: t('action.save'), color: 'green', loading, disabled: !isChanged, onClick: handleSave },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <HStack gap="4">
        <Input placeholder={t('searchTag.name')} maxLength={30} value={input} className={style.input} onChange={handleInput} />
        <Button name={t('action.add')} color="blue" onClick={handleAdd} />
      </HStack>
      <div className={style.count}>{t('searchTag.count', { count: items.length, total: editTags.length })}</div>
      <div className={style.list}>
        {items.length === 0 ? (
          <div className={style.empty}>{t('searchTag.empty')}</div>
        ) : (
          items.map(({ tag, index }) => (
            <div key={tag.name} className={cx(style.item, dragIndex === index && style.dragging, dragOverIndex === index && style.drag_over)} {...dragItem(index)}>
              <span className={style.drag_handle}>
                <IconGrip size="12" />
              </span>
              <span className={style.name}>{tag.name}</span>
              <div className={style.actions}>
                <button type="button" title={t('searchTag.up')} className={style.move} disabled={index === 0} onClick={() => handleMove(index, -1)}>
                  <IconArrow size="14" type="up" />
                </button>
                <button type="button" title={t('searchTag.down')} className={style.move} disabled={index === editTags.length - 1} onClick={() => handleMove(index, 1)}>
                  <IconArrow size="14" type="down" />
                </button>
                <ButtonTrash size="m" background="gray" onClick={() => handleDelete(index)} />
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  )
}
