import { MouseEvent, useState } from 'react'
import { createPortal } from 'react-dom'
import { Locale } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import ExImage from 'components/parts/ExImage'
import LightBoxZoom, { ZoomPoint } from 'components/widgets/LightBox/Zoom'
import style from './Detail.module.scss'

interface Props {
  name: string
  alt: string
  isNarrow?: boolean
}

export default function ScreenShot(props: Props): React.JSX.Element {
  const { name, alt, isNarrow = false } = props

  const router = useRouter()
  const [point, setPoint] = useState<ZoomPoint>()

  const locale = router.locale === Locale.En ? Locale.En : Locale.Ja
  const src = `/image/guide/${name}_${locale}.jpg`

  const handleClose = () => setPoint(undefined)

  const handleOpen = (e: MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setPoint({ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height })
  }

  return (
    <>
      <ExImage src={src} alt={alt} className={cx(style.shot, isNarrow && style.narrow)} onClick={handleOpen} />
      {point && createPortal(<LightBoxZoom src={src} alt={alt} point={point} onClose={handleClose} />, document.body)}
    </>
  )
}
