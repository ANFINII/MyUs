import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { meParams } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import { TableSort } from 'components/parts/DataTable'

interface OutProps {
  searchProps: {
    value: string
    placeholder: string
    onChange: (e: ChangeEvent<HTMLInputElement>) => void
    onSearch: () => void
  }
  sort: TableSort
  handleFilter: (values: Record<string, string>) => void
}

export function useListQuery(): OutProps {
  const router = useRouter()
  const { t } = useTranslation()
  const querySearch = String(router.query.search ?? '')
  const [prevSearch, setPrevSearch] = useState<string>(querySearch)
  const [search, setSearch] = useState<string>(querySearch)

  if (prevSearch !== querySearch) {
    setPrevSearch(querySearch)
    setSearch(querySearch)
  }

  const { column, isAsc = false } = meParams(router.query)

  const handleQuery = (values: Record<string, string | undefined>) => router.push({ pathname: router.pathname, query: { ...router.query, ...values, page: undefined, video: undefined } })
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSearch = () => handleQuery({ search: search || undefined })
  const handleSort = (key: string) => handleQuery({ column: key, asc: column === key && !isAsc ? 'true' : undefined })
  const handleFilter = (values: Record<string, string>) => handleQuery(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value || undefined])))

  return { searchProps: { value: search, placeholder: t('filter.searchTitle'), onChange: handleChange, onSearch: handleSearch }, sort: { key: column, isAsc, onChange: handleSort }, handleFilter }
}
