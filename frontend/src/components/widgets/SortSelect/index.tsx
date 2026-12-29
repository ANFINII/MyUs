import { useTranslation } from 'react-i18next'
import { MediaSort } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import IconAward from 'components/parts/Icon/Award'
import IconChart from 'components/parts/Icon/Chart'
import IconClock from 'components/parts/Icon/Clock'
import SortMenu from 'components/widgets/SortMenu'

interface Props {
  value: MediaSort
  sorts: MediaSort[]
  hasLabel?: boolean
}

export default function SortSelect(props: Props): React.JSX.Element {
  const { value, sorts, hasLabel = true } = props

  const router = useRouter()
  const { t } = useTranslation()

  const sortIcons = {
    [MediaSort.Latest]: <IconClock size="16" />,
    [MediaSort.Recommend]: <IconAward size="16" />,
    [MediaSort.Trending]: <IconChart size="16" />,
  }

  const handleSort = (sort: MediaSort) => router.push({ pathname: router.pathname, query: { ...router.query, sort, page: undefined, video: undefined } })

  const items = sorts.map((sort) => ({
    icon: sortIcons[sort],
    label: t(`mediaSort.${sort}`),
    isActive: sort === value,
    onClick: () => handleSort(sort),
  }))

  return <SortMenu title={t('action.sort')} size="20" label={hasLabel ? t(`mediaSort.${value}`) : undefined} items={items} />
}
