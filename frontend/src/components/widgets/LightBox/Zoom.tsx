import { MouseEvent, SyntheticEvent } from 'react'
import ButtonClose from 'components/parts/Button/Close'
import style from './LightBox.module.scss'

export interface ZoomPoint {
  x: number
  y: number
}

interface Props {
  src: string
  alt: string
  point: ZoomPoint
  onClose: () => void
}

export default function LightBoxZoom(props: Props): React.JSX.Element {
  const { src, alt, point, onClose } = props

  const handleImage = (e: MouseEvent) => e.stopPropagation()

  const handleLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const image = e.currentTarget
    const box = image.parentElement
    if (!box) return
    box.scrollTo(image.offsetLeft + image.offsetWidth * point.x - box.clientWidth / 2, image.offsetTop + image.offsetHeight * point.y - box.clientHeight / 2)
  }

  return (
    <div className={style.light_box} onClick={onClose}>
      <div className={style.zoom}>
        <img src={src} alt={alt} onClick={handleImage} onLoad={handleLoad} />
      </div>
      <ButtonClose size="xl" background="image" className={style.zoom_close} onClick={onClose} />
    </div>
  )
}
