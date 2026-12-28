import { useState } from 'react'
import { createPortal } from 'react-dom'
import ExImage from 'components/parts/ExImage'
import LightBoxOverlay from './Overlay'

interface Props {
  size?: string
  width?: string
  height?: string
  src: string
  alt?: string
  title?: string
  className?: string
  isScroll?: boolean
}

export default function LightBox(props: Props): React.JSX.Element {
  const { isScroll, ...image } = props

  const [open, setOpen] = useState<boolean>(false)

  const handleToggle = () => setOpen(!open)
  const handleClose = () => setOpen(false)

  return (
    <>
      <ExImage {...image} onClick={handleToggle} />
      {open && createPortal(<LightBoxOverlay src={image.src} alt={image.alt} title={image.title} isScroll={isScroll} onClose={handleClose} />, document.body)}
    </>
  )
}
