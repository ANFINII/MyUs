import cx from 'utils/functions/cx'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import style from './LightBox.module.scss'

interface Props {
  src: string
  alt?: string
  title?: string
  isScroll?: boolean
  onClose: () => void
}

export default function LightBoxOverlay(props: Props): React.JSX.Element {
  const { src, alt, title, isScroll = false, onClose } = props

  return (
    <div className={style.light_box} onClick={onClose}>
      <div className={cx(style.image_box, isScroll && style.scroll)}>
        <div>
          <div className={style.image}>
            <ExImage src={src} alt={alt} title={title} onClick={(e) => e.stopPropagation()} />
          </div>
          <div className={style.cross}>
            <ButtonClose size="xl" background="dark" onClick={onClose} />
          </div>
        </div>
      </div>
    </div>
  )
}
