import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'types/internal/follow'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import FollowCard from 'components/widgets/Card/Follow'
import CardList from 'components/widgets/Card/List'

interface Props {
  data: FollowUserOut[]
}

export default function Followees(props: Props): React.JSX.Element {
  const { data } = props

  const router = useRouter()
  const { t } = useTranslation()
  const search = useSearch(data.length)

  return (
    <Main title="Following" search={search}>
      <div className="mt_16">
        <Button color="blue" size="s" name={t('menu.followee.follower')} className="w_80" onClick={() => router.push('/menu/follower')} />
        <span className="ml_16">{t('menu.followee.count', { count: data.length })}</span>
      </div>
      <CardList items={data} Content={FollowCard} />
    </Main>
  )
}
