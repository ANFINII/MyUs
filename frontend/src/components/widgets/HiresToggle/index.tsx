import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import IconHires from 'components/parts/Icon/Hires'
import style from './HiresToggle.module.scss'

interface Props {
  size: string
  label?: string
  className?: string
}

export default function HiresToggle(props: Props): React.JSX.Element {
  const { size, label, className } = props

  const { t } = useTranslation()
  const { isHires, toggleHires } = useAudioPlayer()

  return (
    <button type="button" title={t('player.hires')} aria-label={t('player.hires')} aria-pressed={isHires} className={cx(style.toggle, isHires && style.active, className)} onClick={toggleHires}>
      <IconHires size={size} type={isHires ? 'fill' : 'line'} />
      {label && <span className={style.label}>{label}</span>}
    </button>
  )
}
