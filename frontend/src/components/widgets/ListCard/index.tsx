import { ChangeEvent } from 'react'
import { FilterItem } from 'types/internal/common'
import IconSearch from 'components/parts/Icon/Search'
import ListFilter from './Filter'
import style from './ListCard.module.scss'

interface Props {
  search?: {
    value: string
    placeholder: string
    onChange: (e: ChangeEvent<HTMLInputElement>) => void
    onSearch?: () => void
  }
  filter?: {
    items: FilterItem[]
    onApply: (values: Record<string, string>) => void
  }
  tools?: React.ReactNode
  tabs?: React.ReactNode
  children: React.ReactNode
}

export default function ListCard(props: Props): React.JSX.Element {
  const { search, filter, tools, tabs, children } = props

  const isFilter = !!filter && filter.items.length > 0

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) search?.onSearch?.()
  }

  const filterButton = isFilter && <ListFilter items={filter.items} onApply={filter.onApply} />

  return (
    <div className={style.card}>
      {(search || isFilter || tools || tabs) && (
        <div className={style.bar}>
          <div className={style.left}>
            {search && (
              <label className={style.search}>
                <IconSearch size="14" />
                <input type="search" value={search.value} placeholder={search.placeholder} aria-label={search.placeholder} onChange={search.onChange} onKeyDown={handleKeyDown} />
              </label>
            )}
            {tabs && tools}
          </div>
          <div className={style.right}>
            {tabs}
            {filterButton}
            {!tabs && tools}
          </div>
        </div>
      )}
      {children}
    </div>
  )
}
