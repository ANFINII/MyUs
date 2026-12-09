import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useDragSort } from 'components/hooks/useDragSort'
import Button from 'components/parts/Button'
import ButtonTrash from 'components/parts/Button/Trash'
import IconGrip from 'components/parts/Icon/Grip'
import Spinner from 'components/parts/Spinner'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import style from './EditArea.module.scss'

interface Item {
  key: string
  label: React.ReactNode
}

interface Candidate extends Item {
  onAdd: () => void
}

interface Chip extends Item {
  onDelete: () => void
}

interface Props {
  input: React.ReactNode
  candidates: Candidate[]
  chips: Chip[]
  limitText: string
  emptyText: string
  isLimit: boolean
  isSearching: boolean
  isSaving: boolean
  drag?: ReturnType<typeof useDragSort>
  onCancel: () => void
  onSave: () => void
}

export default function MediaEditArea(props: Props): React.JSX.Element {
  const { input, candidates, chips, limitText, emptyText, isLimit, isSearching, isSaving, drag, onCancel, onSave } = props

  const { t } = useTranslation()

  return (
    <VStack gap="2" className={style.edit_area}>
      {input}
      <VStack gap="1" className={style.list}>
        {isLimit ? (
          <span className={style.empty}>{limitText}</span>
        ) : isSearching ? (
          <HStack justify="center" className={style.loading}>
            <Spinner color="gray" size="s" />
          </HStack>
        ) : candidates.length > 0 ? (
          candidates.map((c) => (
            <HStack key={c.key} gap="2" justify="between" className={style.row}>
              <span className={style.name}>{c.label}</span>
              <Button size="s" color="blue" name={t('action.add')} onClick={c.onAdd} />
            </HStack>
          ))
        ) : (
          <span className={style.empty}>{emptyText}</span>
        )}
      </VStack>
      <HStack gap="4" wrap>
        {chips.map((c, index) => (
          <span key={c.key} className={cx(style.chip, drag?.dragIndex === index && style.dragging, drag?.dragOverIndex === index && style.drag_over)} {...drag?.dragItem(index)}>
            {drag && (
              <span className={style.drag_handle}>
                <IconGrip size="12" />
              </span>
            )}
            {c.label}
            <ButtonTrash title={t('action.delete')} size="s" background="gray" className={style.chip_trash} onClick={c.onDelete} />
          </span>
        ))}
      </HStack>
      <HStack gap="2" className={style.actions}>
        <Button size="s" name={t('action.cancel')} disabled={isSaving} onClick={onCancel} />
        <Button size="s" color="green" name={t('action.save')} loading={isSaving} onClick={onSave} />
      </HStack>
    </VStack>
  )
}
