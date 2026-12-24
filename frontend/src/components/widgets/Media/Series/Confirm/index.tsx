import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import style from './Confirm.module.scss'

interface Props {
  seriesTitle: string
  position: string
  title: string
  thumbnail: string
  isNext: boolean
  loading: boolean
  onClose: () => void
  onRead: () => void
}

export default function MediaSeriesConfirm(props: Props): React.JSX.Element {
  const { seriesTitle, position, title, thumbnail, isNext, loading, onClose, onRead } = props

  const { t } = useTranslation()

  return (
    <section className={style.box}>
      <p className={style.confirm}>{isNext ? t('media.comic.nextConfirm') : t('media.comic.prevConfirm')}</p>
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
        <Button name={isNext ? t('media.comic.next') : t('media.comic.prev')} color="blue" loading={loading} onClick={onRead} />
      </div>
    </section>
  )
}
