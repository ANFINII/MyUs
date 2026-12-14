import { useTranslation } from 'react-i18next'
import { SeriesOut } from 'api/schema/media/collection/series'
import CollectionCard from 'components/widgets/Card/Collection'

interface Props {
  item: SeriesOut
}

export default function SeriesCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, mediaType, title, count, thumbnail, updatedAt } = item

  const { t } = useTranslation()

  return (
    <CollectionCard
      href={`/userpage/series/${ulid}`}
      thumbnail={thumbnail}
      count={t('media.series.count', { count })}
      title={title}
      sub={mediaType}
      updatedAt={updatedAt}
    />
  )
}
