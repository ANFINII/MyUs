import { Video } from 'types/internal/media/output'
import Main from 'components/layout/Main'
import CardList from 'components/widgets/Card/List'
import WatchLaterCard from './WatchLaterCard'

interface Props {
  data: Video[]
}

export default function WatchLater(props: Props): React.JSX.Element {
  const { data } = props

  return (
    <Main title="Watch Later">
      <CardList items={data} Content={WatchLaterCard} />
    </Main>
  )
}
