import { useTranslation } from 'react-i18next'
import { HomeOut } from 'api/schema/media'
import Main from 'components/layout/Main'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import Empty from 'components/widgets/Status/Empty'

interface Props {
  data: HomeOut
}

export default function WatchHistory(props: Props): React.JSX.Element {
  const { data } = props
  const { videos, audios, blogs, comics, pictures, chats } = data

  const { t } = useTranslation()

  const isEmpty = [videos, audios, blogs, comics, pictures, chats].every((items) => items.length === 0)

  return <Main title="Watch History">{isEmpty ? <Empty content={t('watchHistory.none')} /> : <MediaIndexList media={data} />}</Main>
}
