import { useTranslation } from 'react-i18next'
import { FilterItem } from 'types/internal/common'
import cx from 'utils/functions/cx'
import IconCross from 'components/parts/Icon/Cross'
import Empty from 'components/widgets/Status/Empty'
import style from './Result.module.scss'

interface Props {
  items: FilterItem[]
  count?: number
  className?: string
  children?: React.ReactNode
  onApply: (values: Record<string, string>) => void
}

export default function FilterResult(props: Props): React.JSX.Element {
  const { items, count, className, children, onApply } = props

  const { t } = useTranslation()

  const chips = items.flatMap((item) => {
    const index = item.options.findIndex((option) => option.value === item.value)
    return index > 0 ? [{ key: item.key, label: item.options[index]!.label }] : []
  })

  return (
    <>
      {chips.length > 0 && (
        <div className={cx(style.chips, className)}>
          {chips.map((chip) => (
            <button key={chip.key} type="button" aria-label={t('filter.remove', { name: chip.label })} className={style.chip} onClick={() => onApply({ [chip.key]: '' })}>
              {chip.label}
              <IconCross size="12" />
            </button>
          ))}
        </div>
      )}
      {children}
      {chips.length > 0 && count === 0 && <Empty content={t('filter.empty')} />}
    </>
  )
}
