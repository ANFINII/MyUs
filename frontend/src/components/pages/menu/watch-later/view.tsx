import { useTranslation } from 'react-i18next'
import { Video } from 'types/internal/media/output'
import Main from 'components/layout/Main'
import CardList from 'components/widgets/Card/List'
import WatchLaterCard from './WatchLaterCard'

interface Props {
  data: Video[]
}

export default function WatchLater(props: Props): React.JSX.Element {
  const { data } = props

  const { t } = useTranslation()

  return (
    <Main title="Watch Later">
      <div className="mt_16">
        <span>{t('menu.watchLater.count', { count: data.length })}</span>
      </div>
      <CardList items={data} Content={WatchLaterCard} />
    </Main>
  )
}
