import { useTranslation } from 'react-i18next'
import { BlogOut } from 'api/schema/media/media'
import { MediaType } from 'utils/constants/enum'
import ImageCard from '../Image'

interface Props {
  item: BlogOut
}

export default function BlogCard(props: Props): React.JSX.Element {
  const { item } = props
  const { ulid, image, isPromotion } = item

  const { t } = useTranslation()

  return <ImageCard mediaType={MediaType.Blog} href={`/media/blog/${ulid}`} image={image} media={item} badge={isPromotion ? t('media.blog.promotionBadge') : ''} />
}
