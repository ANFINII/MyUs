import { useTranslation } from 'react-i18next'
import { Money } from 'types/internal/payment'
import { AdsType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import style from './TypeSelect.module.scss'

interface Props {
  type: AdsType
  weekly?: Money
  isOneLimit?: boolean
  onChange?: (type: AdsType) => void
}

export default function TypeSelect(props: Props): React.JSX.Element {
  const { type, weekly, isOneLimit = false, onChange } = props

  const { t, i18n } = useTranslation()

  const isOneDisable = isOneLimit || (!onChange && type !== AdsType.One)
  const isAllDisable = !onChange && type !== AdsType.All

  const handleOne = () => {
    if (isOneDisable) return
    onChange?.(AdsType.One)
  }

  const handleAll = () => onChange?.(AdsType.All)

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.type')}</p>
      <div className={style.cards}>
        <div className={cx(style.card, type === AdsType.One && style.active, isOneDisable && style.disable, onChange && style.clickable)} onClick={handleOne}>
          <div className={style.header}>
            <span className={style.name}>{t('manage.advertise.one')}</span>
            <span className={style.badge}>{t('manage.advertise.oneBadge')}</span>
          </div>
          <p className={style.description}>{isOneLimit ? t('manage.advertise.oneLimit') : t('manage.advertise.oneDescription')}</p>
        </div>
        <div className={cx(style.card, type === AdsType.All && style.active, isAllDisable && style.disable, onChange && style.clickable)} onClick={handleAll}>
          <div className={style.header}>
            <span className={style.name}>{t('manage.advertise.all')}</span>
            <span className={cx(style.badge, style.paid)}>{t('manage.advertise.allBadge')}</span>
          </div>
          <p className={style.description}>{t('manage.advertise.allDescription')}</p>
          {weekly && <p className={style.from}>{t('manage.advertise.weeklyFrom', { price: formatPrice(weekly.amount, weekly.currency, i18n.language) })}</p>}
        </div>
      </div>
    </div>
  )
}
