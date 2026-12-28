import { ChangeEvent, KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import IconSearch from 'components/parts/Icon/Search'
import style from './Search.module.scss'

interface Props {
  value: string
  isSmall?: boolean
  className?: string
  onChange: (value: string) => void
  onEnter?: () => void
}

export default function GuideSearch(props: Props): React.JSX.Element {
  const { value, isSmall = false, className, onChange, onEnter } = props

  const { t } = useTranslation()

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) onEnter?.()
  }

  return (
    <label className={cx(style.search, isSmall && style.small, className)}>
      <IconSearch size="16" />
      <input type="search" value={value} placeholder={t('menu.guide.search')} aria-label={t('menu.guide.search')} onChange={handleChange} onKeyDown={handleKeyDown} />
    </label>
  )
}
