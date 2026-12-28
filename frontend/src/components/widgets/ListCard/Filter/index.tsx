import { ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FilterItem } from 'types/internal/common'
import cx from 'utils/functions/cx'
import { useClickOutside } from 'components/hooks/useClickOutside'
import Button from 'components/parts/Button'
import IconFilter from 'components/parts/Icon/Filter'
import Select from 'components/parts/Input/Select'
import style from './Filter.module.scss'

interface Props {
  items: FilterItem[]
  isLeft: boolean
  onApply: (values: Record<string, string>) => void
}

export default function ListFilter(props: Props): React.JSX.Element {
  const { items, isLeft, onApply } = props

  const { t } = useTranslation()
  const buttonRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [values, setValues] = useState<Record<string, string>>({})
  useClickOutside({ actionRef: panelRef, triggerRef: buttonRef, isActive: isOpen, onClick: () => setIsOpen(false) })

  const isWide = items.length > 1
  const handleClose = () => setIsOpen(false)
  const handleSelect = (key: string) => (e: ChangeEvent<HTMLSelectElement>) => setValues({ ...values, [key]: e.target.value })

  const handleOpen = () => {
    setValues(Object.fromEntries(items.map((item) => [item.key, item.value])))
    setIsOpen(!isOpen)
  }

  const handleApply = () => {
    onApply(values)
    setIsOpen(false)
  }

  return (
    <div className={style.filter}>
      <div ref={buttonRef}>
        <Button name={t('filter.title')} size="s" icon={<IconFilter size="14" />} className={style.trigger} onClick={handleOpen} />
      </div>
      {isOpen && (
        <div ref={panelRef} role="dialog" aria-label={t('filter.title')} className={cx(style.panel, isWide && style.wide, isLeft && style.left)}>
          <p className={style.title}>{t('filter.title')}</p>
          <div className={cx(style.content, isWide && style.columns)}>
            {items.map((item) => (
              <Select key={item.key} label={item.label} value={values[item.key] ?? item.value} options={item.options} full onChange={handleSelect(item.key)} />
            ))}
          </div>
          <div className={style.footer}>
            <Button name={t('action.cancel')} className={style.button} onClick={handleClose} />
            <Button name={t('filter.apply')} color="blue" className={style.button} onClick={handleApply} />
          </div>
        </div>
      )}
    </div>
  )
}
