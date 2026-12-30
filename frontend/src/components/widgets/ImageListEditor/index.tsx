import { ChangeEvent, RefObject, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageItem } from 'types/internal/media/common'
import cx from 'utils/functions/cx'
import { previewUrl } from 'utils/functions/file'
import { useDragSort } from 'components/hooks/useDragSort'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import style from './ImageListEditor.module.scss'

interface Props {
  label?: string
  addLabel?: string
  hint?: string
  inputRef?: RefObject<HTMLInputElement | null>
  thumbnail?: string
  items: ImageItem[]
  max?: number
  accept?: string
  error?: string
  required?: boolean
  onChange: (items: ImageItem[]) => void
}

export default function ImageListEditor(props: Props): React.JSX.Element {
  const { label, addLabel = '', hint, inputRef, thumbnail, items, max = Infinity, accept = 'image/*', error, required = false, onChange } = props

  const { t } = useTranslation()
  const ownRef = useRef<HTMLInputElement>(null)
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(items, onChange)

  const inputEl = inputRef ?? ownRef
  const isCompact = !!inputRef
  const isError = error === '' && required && items.length === 0
  const handleAddClick = () => inputEl.current?.click()

  const handleAdd = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, max - items.length)
    const added = files.map((file) => ({ key: crypto.randomUUID(), src: previewUrl(file), file }))
    onChange([...items, ...added])
    e.target.value = ''
  }

  const handleMove = (index: number, offset: number) => () => {
    const next = index + offset
    if (next < 0 || next >= items.length) return
    const moved = [...items]
    const [item] = moved.splice(index, 1)
    if (item === undefined) return
    moved.splice(next, 0, item)
    onChange(moved)
  }

  const handleRemove = (index: number) => () => {
    const item = items[index]
    if (item?.file) URL.revokeObjectURL(item.src)
    onChange(items.filter((_, i) => i !== index))
  }

  return (
    <div className={cx(style.editor, isCompact && style.compact)}>
      {!isCompact && (
        <span className={style.label}>
          {label}
          {required && <span className={style.required}>*</span>}
        </span>
      )}
      <ul className={cx(style.items, isError && style.error)}>
        {thumbnail && (
          <li className={cx(style.item, style.thumbnail)}>
            <ExImage src={thumbnail} className={style.image} />
            <Badge label={t('manage.form.thumbnail')} color="dark" size="s" isClear className={style.number} />
          </li>
        )}
        {items.map((item, index) => (
          <li key={item.key} className={cx(style.item, dragIndex === index && style.dragging, dragOverIndex === index && style.drag_over)} {...dragItem(index)}>
            <ExImage src={item.thumbnail ?? item.src} className={style.image} />
            <Badge label={String(index + 1)} color="dark" size="s" isClear className={style.number} />
            <div className={style.actions}>
              <button type="button" className={style.action} title={t('manage.form.pagePrev')} disabled={index === 0} onClick={handleMove(index, -1)}>
                <IconChevron size="14" type="left" />
              </button>
              <button type="button" className={style.action} title={t('manage.form.pageNext')} disabled={index === items.length - 1} onClick={handleMove(index, 1)}>
                <IconChevron size="14" type="right" />
              </button>
              <ButtonClose title={t('action.remove')} onClick={handleRemove(index)} />
            </div>
          </li>
        ))}
      </ul>
      <input ref={inputEl} type="file" accept={accept} multiple hidden onChange={handleAdd} />
      {!isCompact && (
        <div className={style.add}>
          {items.length < max && <Button name={addLabel} color="white" size="s" onClick={handleAddClick} />}
          <p className={style.hint}>{hint}</p>
        </div>
      )}
    </div>
  )
}
