import { useTranslation } from 'react-i18next'
import { PlaylistOut } from 'types/internal/playlist'
import IconPlaylist from 'components/parts/Icon/Playlist'
import CollectionCard from 'components/widgets/Card/Collection'

interface Props {
  item: PlaylistOut
}

export default function PlaylistCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, title, description, count, image } = item

  const { t } = useTranslation()

  return (
    <CollectionCard
      href={`/userpage/playlist/${ulid}`}
      image={image}
      icon={<IconPlaylist size="48" />}
      count={t('playlist.count', { count })}
      title={title}
      sub={description}
    />
  )
}
