import { useTranslation } from 'react-i18next'
import { Option } from 'types/internal/common'
import { PurchaseKind } from 'types/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { MoneyOut } from 'api/schema/payment'
import { formatPrice } from 'utils/functions/price'
import { useUser } from 'components/hooks/useUser'
import Avatar from 'components/parts/Avatar'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import Modal from 'components/parts/Modal'
import style from './PurchaseModal.module.scss'

interface Props {
  open: boolean
  onClose: () => void
  kind: PurchaseKind
  title: string
  thumbnail?: string
  name?: string
  labels?: string[]
  rows?: Option[]
  channel?: ChannelOut
  price: MoneyOut
  isClosed?: boolean
  isReflecting?: boolean
  action: NonNullable<React.ComponentProps<typeof Modal>['actions']>[number]
}

export default function PurchaseModal(props: Props): React.JSX.Element {
  const { open, onClose, kind, title, thumbnail, name, labels = [], rows = [], channel, price, isClosed, isReflecting, action } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()

  const isMonthly = kind === 'plan' || kind === 'planChange'
  const isOwnNotice = kind === 'plan' || kind === 'planChange' || kind === 'advertise'
  const isStopped = isReflecting || isClosed
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: onClose }

  return (
    <Modal open={open} onClose={onClose} title={title} actions={isStopped ? [cancel] : [action, cancel]}>
      {name && (
        <div className={style.item}>
          {thumbnail && <ExImage src={thumbnail} width="72" height="72" className={style.thumbnail} />}
          <div className={style.info}>
            <p className={style.name}>{name}</p>
            {!isClosed && labels.map((label) => <p key={label} className={style.label}>{label}</p>)}
            {channel && (
              <div className={style.channel}>
                <Avatar src={channel.avatar} title={channel.name} size="20" color="grey" />
                <span>{channel.name}</span>
              </div>
            )}
          </div>
        </div>
      )}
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
      {isStopped ? (
        <p className={style.closed}>{t(isReflecting ? 'purchase.reflecting' : 'media.saleClosed')}</p>
      ) : (
        <>
          <div className={style.pay}>
            <span>{t('purchase.total')}</span>
            <p className={style.price}>
              {formatPrice(price.amount, price.currency, i18n.language)}
              {isMonthly && <span className={style.unit}>{t('membership.perMonth')}</span>}
              <span className={style.tax}>{t('membership.tax')}</span>
            </p>
          </div>
          <div className={style.band}>
            <p className={style.note}>{user.isActive ? t(`purchase.${kind}.note`) : t('purchase.login')}</p>
            <p className={style.notice}>{t(isOwnNotice ? `purchase.${kind}.notice` : 'purchase.contentNotice')}</p>
            <div className={style.terms}>
              <Link href="/menu/commerce" isNewTab>
                {t('menu.commerce.title')}
              </Link>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
