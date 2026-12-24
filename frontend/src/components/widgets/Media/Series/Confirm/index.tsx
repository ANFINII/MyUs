import { useTranslation } from 'react-i18next'
import { MediaPath } from 'utils/constants/enum'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import style from './Confirm.module.scss'

interface Props {
  mediaPath: MediaPath.Comic | MediaPath.Picture
  seriesTitle: string
  position: string
  title: string
  thumbnail: string
  isNext: boolean
  loading: boolean
  onClose: () => void
  onMove: () => void
}

export default function MediaSeriesConfirm(props: Props): React.JSX.Element {
  const { mediaPath, seriesTitle, position, title, thumbnail, isNext, loading, onClose, onMove } = props

  const { t } = useTranslation()

  const direction = isNext ? 'next' : 'prev'

  return (
    <section className={style.box}>
      <p className={style.confirm}>{t(`media.${mediaPath}.${direction}Confirm`)}</p>
      <div className={style.item}>
        <ExImage src={thumbnail} className={style.thumbnail} />
        <div className={style.texts}>
          <p className={style.series}>
            <span className={style.series_title}>{seriesTitle}</span>
            <span className={style.position}>{position}</span>
          </p>
          <p className={style.title}>{title}</p>
        </div>
      </div>
      <div className={style.buttons}>
        <Button name={t('action.close')} onClick={onClose} />
        <Button name={t(`media.${mediaPath}.${direction}`)} color="blue" loading={loading} onClick={onMove} />
      </div>
    </section>
  )
}
