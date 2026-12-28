import { MouseEvent, useState } from 'react'
import { createPortal } from 'react-dom'
import cx from 'utils/functions/cx'
import ExImage from 'components/parts/ExImage'
import LightBoxZoom, { ZoomPoint } from 'components/widgets/LightBox/Zoom'
import style from './Detail.module.scss'

interface Props {
  src: string
  alt: string
  width?: string
  height?: string
  isWide?: boolean
}

export default function GuideShot(props: Props): React.JSX.Element {
  const { src, alt, width, height, isWide = false } = props

  const [point, setPoint] = useState<ZoomPoint>()

  const handleClose = () => setPoint(undefined)

  const handleOpen = (e: MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setPoint({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
  }

  return (
    <>
      <ExImage src={src} alt={alt} width={width} height={height} className={cx(style.shot, isWide && style.wide)} onClick={handleOpen} />
      {point && createPortal(<LightBoxZoom src={src} alt={alt} point={point} onClose={handleClose} />, document.body)}
    </>
  )
}
