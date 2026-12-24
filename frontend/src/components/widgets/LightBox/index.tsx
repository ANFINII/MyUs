import { useState } from 'react'
import { createPortal } from 'react-dom'
import ExImage from 'components/parts/ExImage'
import LightBoxOverlay from './Overlay'

interface Props {
  size?: string
  width?: string
  height?: string
  src: string
  title?: string
  className?: string
}

export default function LightBox(props: Props): React.JSX.Element {
  const { src, title } = props

  const [open, setOpen] = useState<boolean>(false)

  const handleToggle = () => setOpen(!open)
  const handleClose = () => setOpen(false)

  return (
    <>
      <ExImage {...props} onClick={handleToggle} />
      {open && createPortal(<LightBoxOverlay src={src} title={title} onClose={handleClose} />, document.body)}
    </>
  )
}
