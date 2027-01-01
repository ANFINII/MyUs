import { useTranslation } from 'react-i18next'
import { FilterItem } from 'types/internal/common'
import { activeFilters } from 'utils/functions/common'
import IconCross from 'components/parts/Icon/Cross'
import style from './FilterChips.module.scss'

interface Props {
  items: FilterItem[]
  onApply: (values: Record<string, string>) => void
}

export default function FilterChips(props: Props): React.JSX.Element {
  const { items, onApply } = props

  const { t } = useTranslation()

  const chips = activeFilters(items).map((item) => ({ key: item.key, label: item.options.find((option) => option.value === item.value)?.label ?? '' }))

  if (chips.length === 0) return <></>

  return (
    <div className={style.chips}>
      {chips.map((chip) => (
        <button key={chip.key} type="button" aria-label={t('filter.remove', { name: chip.label })} className={style.chip} onClick={() => onApply({ [chip.key]: '' })}>
          {chip.label}
          <IconCross size="12" />
        </button>
      ))}
    </div>
  )
}
