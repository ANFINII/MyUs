import cx from 'utils/functions/cx'
import ExImage from 'components/parts/ExImage'
import style from './Thumbnail.module.scss'

interface Props {
  image: string
  video?: string
  className?: string
}

export default function CardThumbnail(props: Props): React.JSX.Element {
  const { image, video, className } = props

  if (video) return <video src={video} poster={image} width="192" height="108" preload="metadata" muted className={cx(style.thumbnail, className)} />

  return <ExImage src={image} width="192" height="108" className={cx(style.thumbnail, className)} />
}
