import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { QueryKey } from '@tanstack/react-query'
import { PurchaseKind } from 'types/internal/payment'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { ProductOut } from 'api/schema/payment'
import { ProductStatus } from 'utils/constants/enum'
import { usePayment } from 'components/hooks/usePayment'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import PurchaseBar from 'components/widgets/PurchaseBar'
import PurchaseModal from 'components/widgets/PurchaseModal'
import style from './Paywall.module.scss'

interface Props {
  kind: PurchaseKind
  heading: string
  title: string
  thumbnail: string
  name?: string
  labels?: string[]
  channel: ChannelOut
  product: ProductOut
  isSaleClosed?: boolean
  isCenter?: boolean
  queryKey: QueryKey
}

export default function Paywall(props: Props): React.JSX.Element {
  const { kind, heading, title, thumbnail, name = heading, labels, channel, product, isSaleClosed = false, isCenter, queryKey } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { loading, handlePayment } = usePayment()
  const isReflecting = useReflect(router.query.paid === product.ulid, queryKey)
  const [isModal, setIsModal] = useState<boolean>(false)

  const isClosed = isSaleClosed || product.status === ProductStatus.Stopped

  const handleLogin = () => router.push('/account/login')
  const handleModal = () => setIsModal(!isModal)
  const handlePurchase = () => handlePayment((locale) => postPaymentProductCheckout({ productUlid: product.ulid, locale }))

  const purchase = { name: t('action.purchase'), color: 'purple' as const, loading, onClick: handlePurchase }
  const login = { name: t('status.login'), color: 'blue' as const, onClick: handleLogin }

  return (
    <>
      <PurchaseBar title={heading} labels={isClosed ? [] : labels} isCenter={isCenter}>
        {isReflecting || isClosed ? (
          <p className={style.state}>{t(isReflecting ? 'purchase.reflecting' : 'media.saleClosed')}</p>
        ) : (
          <Button name={t('action.purchase')} color="purple" size={isCenter ? 'm' : 's'} onClick={handleModal} />
        )}
      </PurchaseBar>
      <PurchaseModal open={isModal} onClose={handleModal} kind={kind} title={title} thumbnail={thumbnail} name={name} labels={labels} channel={channel} price={product.price} isClosed={isClosed} isReflecting={isReflecting} action={user.isActive ? purchase : login} />
    </>
  )
}
