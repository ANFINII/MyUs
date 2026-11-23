import { useTranslation } from 'react-i18next'
import { Money } from 'types/internal/payment'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import Button from 'components/parts/Button'
import style from './PlanCard.module.scss'

export interface Plan {
  name: string
  features: PlanFeature[]
}

interface PlanFeature {
  key: 'individualAds' | 'hideGlobalAds' | 'paidContent' | 'longHires' | 'playlist' | 'series' | 'basic' | 'mediaPost' | 'withAds' | 'videoUpload'
  count?: number
  value?: string
  isDetailOnly?: boolean
}

interface Props {
  plan: Plan
  price?: Money
  active: boolean
  current?: boolean
  showPurchase?: boolean
  disabled?: boolean
  loading?: boolean
  onClick?: () => void
  onPurchase?: (plan: string) => void
}

export default function PlanCard(props: Props): React.JSX.Element {
  const { plan, price, active, onClick, onPurchase, current = false, showPurchase = true, disabled = false, loading = false } = props
  const { name, features } = plan

  const cardFeatures = features.filter((feature) => !feature.isDetailOnly)

  const { t, i18n } = useTranslation()

  const handleClick = current ? undefined : onClick
  const handlePurchase = () => onPurchase?.(name)

  return (
    <div className={cx(style.plan, active && style.active, handleClick && style.clickable, current && style.current)} onClick={handleClick}>
      <div className={style.name}>
        {name}
        {current && <span className={style.current_label}>{t('setting.payment.current')}</span>}
      </div>
      {price && (
        <div className={style.price}>
          <span>{formatPrice(price.amount, price.currency, i18n.language)}</span>
          <span className={style.price_unit}>{t('setting.payment.perMonth')}</span>
        </div>
      )}
      <ul className={style.features}>
        {cardFeatures.map((feature) => (
          <li key={feature.key} className={style.feature}>
            {t(`setting.payment.features.${feature.key}`)}
          </li>
        ))}
      </ul>
      {showPurchase && name !== 'Free' && <Button color="purple" size="l" name={t('setting.payment.purchase')} disabled={disabled} loading={loading} onClick={handlePurchase} />}
    </div>
  )
}
