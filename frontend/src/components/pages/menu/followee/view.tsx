import { useTranslation } from 'react-i18next'
import { FollowUserOut } from 'api/schema/user/follow'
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

  const button = <Button color="blue" size="s" name={t('menu.followee.follower')} className="w_80" onClick={() => router.push('/menu/follower')} />

  return (
    <Main title="Followee" search={search} button={button}>
      <div className="mt_16">
        <span>{t('menu.followee.count', { count: data.length })}</span>
      </div>
      <CardList items={data} Content={FollowCard} />
    </Main>
  )
}
