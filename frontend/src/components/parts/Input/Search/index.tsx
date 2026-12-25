import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { searchPathname } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import IconSearch from 'components/parts/Icon/Search'
import style from './Search.module.scss'

interface Props {
  value?: string
  isFull?: boolean
  autoFocus?: boolean
  className?: string
  action?: React.ReactNode
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void
  onSearch?: () => void
}

export default function Search(props: Props): React.JSX.Element {
  const { value, isFull = false, autoFocus = false, className, action, onChange, onSearch } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleSearch = () => {
    const query = { ...(value && { search: value }), ...(router.pathname === '/media/video' && router.query.type && { type: String(router.query.type) }) }
    router.push({ pathname: searchPathname(router.pathname), query })
    onSearch?.()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch()
  }

  return (
    <div className={cx(style.searchbar, isFull && style.full, className)}>
      <input type="search" name="search" placeholder={t('input.search')} value={value} autoFocus={autoFocus} onChange={onChange} onKeyDown={handleKeyDown} className={style.input} />
      {action && <div className={style.action}>{action}</div>}
      <button onClick={handleSearch} className={style.icon}>
        <IconSearch size="16" />
      </button>
    </div>
  )
}
