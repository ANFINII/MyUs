import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { MediaSort } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import SelectBox from 'components/parts/Input/SelectBox'

interface Props {
  value: MediaSort
  sorts: MediaSort[]
}

export default function SortSelect(props: Props): React.JSX.Element {
  const { value, sorts } = props

  const router = useRouter()
  const { t } = useTranslation()

  const options = sorts.map((sort) => ({ label: t(`mediaSort.${sort}`), value: sort }))

  const handleSort = (e: ChangeEvent<HTMLSelectElement>) => router.push({ pathname: router.pathname, query: { ...router.query, sort: e.target.value, page: undefined } })

  return <SelectBox value={value} options={options} onChange={handleSort} />
}
