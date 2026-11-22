import { ChangeEvent, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageItem } from 'types/internal/media/input'
import cx from 'utils/functions/cx'
import { previewUrl } from 'utils/functions/file'
import { useDragSort } from 'components/hooks/useDragSort'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconChevront from 'components/parts/Icon/Chevront'
import IconCross from 'components/parts/Icon/Cross'
import style from './ImageListEditor.module.scss'

interface Props {
  label: string
  addLabel: string
  hint: string
  items: ImageItem[]
  max?: number
  error?: string
  required?: boolean
  onChange: (items: ImageItem[]) => void
}

export default function ImageListEditor(props: Props): React.JSX.Element {
  const { label, addLabel, hint, items, max = Infinity, error, required = false, onChange } = props

  const { t } = useTranslation()
  const inputEl = useRef<HTMLInputElement>(null)
  const { dragIndex, dragOverIndex, dragItem } = useDragSort(items, onChange)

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
    <div className={style.editor}>
      <span className={style.label}>
        {label}
        {required && <span className={style.required}>*</span>}
      </span>
      <ul className={cx(style.items, isError && style.error)}>
        {items.map((item, index) => (
          <li key={item.key} className={cx(style.item, dragIndex === index && style.dragging, dragOverIndex === index && style.drag_over)} {...dragItem(index)}>
            <ExImage src={item.src} className={style.image} />
            <span className={style.number}>{index + 1}</span>
            <div className={style.actions}>
              <button type="button" className={style.action} title={t('manage.form.pagePrev')} disabled={index === 0} onClick={handleMove(index, -1)}>
                <IconChevront width="14" height="14" type="left" />
              </button>
              <button type="button" className={style.action} title={t('manage.form.pageNext')} disabled={index === items.length - 1} onClick={handleMove(index, 1)}>
                <IconChevront width="14" height="14" type="right" />
              </button>
              <button type="button" className={style.action} title={t('manage.form.pageRemove')} onClick={handleRemove(index)}>
                <IconCross size="14" />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <input ref={inputEl} type="file" accept="image/*" multiple hidden onChange={handleAdd} />
      <div className={style.add}>
        {items.length < max && <Button color="white" size="s" name={addLabel} onClick={handleAddClick} />}
        <p className={style.hint}>{hint}</p>
      </div>
    </div>
  )
}
