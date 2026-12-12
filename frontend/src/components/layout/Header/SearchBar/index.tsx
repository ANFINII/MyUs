import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import IconArrow from 'components/parts/Icon/Arrow'
import Search from 'components/parts/Input/Search'
import QuipTrend from 'components/widgets/Quip/Trend'
import style from './SearchBar.module.scss'

interface Props {
  value: string
  isQuip: boolean
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  onClose: () => void
}

export default function SearchBar(props: Props): React.JSX.Element {
  const { value, isQuip, onChange, onClose } = props

  const { t } = useTranslation()

  return (
    <div className={style.search_bar}>
      <button type="button" className={style.back} onClick={onClose}>
        <IconArrow size="20" type="left" />
      </button>
      <Search value={value} isFull autoFocus onChange={onChange} onSearch={onClose} />
      {isQuip && <QuipTrend title={t('quip.trend.heading')} className={style.trend} onClick={onClose} />}
    </div>
  )
}
