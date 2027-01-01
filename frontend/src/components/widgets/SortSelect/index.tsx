import { useTranslation } from 'react-i18next'
import { FollowSort, MediaSort } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import IconAward from 'components/parts/Icon/Award'
import IconChart from 'components/parts/Icon/Chart'
import IconClock from 'components/parts/Icon/Clock'
import IconHistory from 'components/parts/Icon/History'
import IconPerson from 'components/parts/Icon/Person'
import SortMenu from 'components/widgets/SortMenu'

type Sort = MediaSort | FollowSort

interface Props {
  value: Sort
  sorts: Sort[]
}

export default function SortSelect(props: Props): React.JSX.Element {
  const { value, sorts } = props

  const router = useRouter()
  const { t } = useTranslation()

  const sortIcons: Record<`${Sort}`, React.JSX.Element> = {
    Latest: <IconClock size="16" />,
    Oldest: <IconHistory size="16" />,
    Recommend: <IconAward size="16" />,
    Trending: <IconChart size="16" />,
    FollowerCount: <IconPerson size="16" type="base" />,
  }

  const handleSort = (sort: Sort) => router.push({ pathname: router.pathname, query: { ...router.query, sort, page: undefined, video: undefined } })

  const items = sorts.map((sort) => ({
    icon: sortIcons[sort],
    label: t(`sort.${sort}`),
    isActive: sort === value,
    onClick: () => handleSort(sort),
  }))

  return <SortMenu title={t('action.sort')} size="20" label={t(`sort.${value}`)} items={items} />
}
