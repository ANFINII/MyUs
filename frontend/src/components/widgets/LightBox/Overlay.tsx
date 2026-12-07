import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import style from './LightBox.module.scss'

interface Props {
  src: string
  title?: string
  onClose: () => void
}

export default function LightBoxOverlay(props: Props): React.JSX.Element {
  const { src, title, onClose } = props

  return (
    <div className={style.light_box} onClick={onClose}>
      <div className={style.image_box}>
        <div>
          <ExImage src={src} title={title} onClick={(e) => e.stopPropagation()} />
          <div className={style.cross}>
            <ButtonClose size="xl" background="dark" onClick={onClose} />
          </div>
        </div>
      </div>
    </div>
  )
}
