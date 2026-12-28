import { useTranslation } from 'react-i18next'
import { Option } from 'types/internal/common'
import { PurchaseKind } from 'types/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { MoneyOut } from 'api/schema/payment'
import { formatPrice } from 'utils/functions/price'
import { useUser } from 'components/hooks/useUser'
import Avatar from 'components/parts/Avatar'
import Link from 'components/parts/Link'
import style from './PurchaseWall.module.scss'

interface Props {
  kind: PurchaseKind
  title: string
  labels?: string[]
  rows?: Option[]
  channel?: ChannelOut
  price: MoneyOut
  isClosed?: boolean
  isReflecting?: boolean
  button?: React.ReactNode
}

export default function PurchaseWall(props: Props): React.JSX.Element {
  const { kind, title, labels = [], rows = [], channel, price, isClosed, isReflecting, button } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()

  const isMonthly = kind === 'plan' || kind === 'planChange'

  return (
    <section className={style.wall}>
      <div className={style.head}>
        {channel && (
          <div className={style.channel}>
            <Avatar src={channel.avatar} title={channel.name} size="40" color="grey" />
            <span>{channel.name}</span>
          </div>
        )}
        <h3 className={style.title}>{title}</h3>
        {!isClosed && labels.map((label) => <p key={label} className={style.label}>{label}</p>)}
        {rows.length > 0 && (
          <dl className={style.rows}>
            {rows.map((row) => (
              <div key={row.label} className={style.data}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className={style.band}>
        {isReflecting || isClosed ? (
          <p className={style.closed}>{t(isReflecting ? 'purchase.reflecting' : 'media.saleClosed')}</p>
        ) : (
          <>
            <div className={style.row}>
              <p className={style.price}>
                {formatPrice(price.amount, price.currency, i18n.language)}
                {isMonthly && <span className={style.unit}>{t('membership.perMonth')}</span>}
                <span className={style.tax}>{t('membership.tax')}</span>
              </p>
              {button}
            </div>
            <div className={style.texts}>
              <p className={style.note}>{user.isActive ? t(`purchase.${kind}.note`) : t('purchase.login')}</p>
              <p className={style.notice}>{t(`purchase.${kind}.notice`)}</p>
              <div className={style.terms}>
                <Link href="/menu/commerce" isNewTab>
                  {t('menu.commerce.title')}
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
