import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'

interface OutProps {
  searchProps: {
    value: string
    placeholder: string
    onChange: (e: ChangeEvent<HTMLInputElement>) => void
    onSearch: () => void
  }
  handleFilter: (values: Record<string, string>) => void
}

export function useListQuery(): OutProps {
  const router = useRouter()
  const { t } = useTranslation()
  const [search, setSearch] = useState<string>(String(router.query.search ?? ''))

  const handleQuery = (values: Record<string, string | undefined>) => router.push({ pathname: router.pathname, query: { ...router.query, ...values, page: undefined, video: undefined } })
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)
  const handleSearch = () => handleQuery({ search: search || undefined })
  const handleFilter = (values: Record<string, string>) => handleQuery(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value || undefined])))

  return { searchProps: { value: search, placeholder: t('filter.searchTitle'), onChange: handleChange, onSearch: handleSearch }, handleFilter }
}
