import { useTranslation } from 'react-i18next'
import { Money } from 'types/internal/payment'
import { AdvertiseType } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import style from './TypeSelect.module.scss'

interface Props {
  type: AdvertiseType
  weekly?: Money
  isOneLimit?: boolean
  onChange?: (type: AdvertiseType) => void
}

export default function TypeSelect(props: Props): React.JSX.Element {
  const { type, weekly, isOneLimit = false, onChange } = props

  const { t, i18n } = useTranslation()

  const isOneDisable = isOneLimit || (!onChange && type !== AdvertiseType.One)
  const isAllDisable = !onChange && type !== AdvertiseType.All

  const handleOne = () => {
    if (isOneDisable) return
    onChange?.(AdvertiseType.One)
  }

  const handleAll = () => onChange?.(AdvertiseType.All)

  return (
    <div className={style.box}>
      <p className={style.label}>{t('manage.advertise.type')}</p>
      <div className={style.cards}>
        <div className={cx(style.card, type === AdvertiseType.One && style.active, isOneDisable && style.disable, onChange && style.clickable)} onClick={handleOne}>
          <div className={style.header}>
            <span className={style.name}>{t('manage.advertise.one')}</span>
            <span className={style.badge}>{t('manage.advertise.oneBadge')}</span>
          </div>
          <p className={style.description}>{isOneLimit ? t('manage.advertise.oneLimit') : t('manage.advertise.oneDescription')}</p>
        </div>
        <div className={cx(style.card, type === AdvertiseType.All && style.active, isAllDisable && style.disable, onChange && style.clickable)} onClick={handleAll}>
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
