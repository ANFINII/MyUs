import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import IconAlert from 'components/parts/Icon/Alert'
import style from './LyricHint.module.scss'

interface Props {
  disabled?: boolean
  onClick: () => void
}

export default function LyricHint(props: Props): React.JSX.Element {
  const { disabled, onClick } = props

  const { t } = useTranslation()

  return (
    <div className={style.lyric_hint}>
      <IconAlert size="14" type="info" className={style.icon} />
      <span>{t('manage.form.lyricHint')}</span>
      <Button color="purple" size="s" name={t('manage.lyric.open')} disabled={disabled} className={style.button} onClick={onClick} />
    </div>
  )
}
