import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import style from './Next.module.scss'

interface Props {
  seriesTitle: string
  position: string
  title: string
  thumbnail: string
  loading: boolean
  onClose: () => void
  onNext: () => void
}

export default function MediaSeriesNext(props: Props): React.JSX.Element {
  const { seriesTitle, position, title, thumbnail, loading, onClose, onNext } = props

  const { t } = useTranslation()

  return (
    <section className={style.next}>
      <p className={style.confirm}>{t('media.comic.nextConfirm')}</p>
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
        <Button name={t('media.comic.next')} color="blue" loading={loading} onClick={onNext} />
      </div>
    </section>
  )
}
