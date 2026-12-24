import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { getHiresDownloadUrl } from 'api/internal/media/common'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { HiresOut } from 'api/schema/media'
import { ProductOut } from 'api/schema/payment'
import { FetchError, ProductStatus } from 'utils/constants/enum'
import { hiresLabel } from 'utils/functions/media/audio'
import { usePayment } from 'components/hooks/usePayment'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ButtonCircle from 'components/parts/Button/Circle'
import IconNote from 'components/parts/Icon/Note'
import Modal from 'components/parts/Modal'
import PurchaseWall from 'components/widgets/PurchaseWall'

interface Props {
  audioUlid: string
  hires: HiresOut
  channel: ChannelOut
  product: ProductOut
  isPurchased: boolean
  className?: string
}

export default function HiresDownload(props: Props): React.JSX.Element {
  const { audioUlid, hires, channel, product, isPurchased, className } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { loading, handleLoading, handlePayment } = usePayment()
  const { handleToast } = useToast()
  const isReflecting = useReflect(router.query.paid === product.ulid && !isPurchased, queryKeys.mediaAudioAll)
  const [isModal, setIsModal] = useState<boolean>(router.query.paid === product.ulid)

  const isClosed = product.status === ProductStatus.Stopped

  const handleLogin = () => router.push('/account/login')
  const handleModal = () => setIsModal(!isModal)
  const handlePurchase = () => handlePayment((locale) => postPaymentProductCheckout({ productUlid: product.ulid, locale }))

  const handleDownload = async () => {
    handleLoading(true)
    const ret = await getHiresDownloadUrl(audioUlid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    router.push(ret.value.url)
  }

  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleModal }
  const download = { name: t('action.download'), color: 'blue' as const, loading, onClick: handleDownload }
  const purchase = { name: t('action.purchase'), color: 'purple' as const, loading, onClick: handlePurchase }
  const login = { name: t('status.login'), color: 'blue' as const, onClick: handleLogin }
  const buy = user.isActive ? purchase : login
  const action = isPurchased ? download : buy
  const actions = !isPurchased && (isClosed || isReflecting) ? [cancel] : [action, cancel]

  return (
    <>
      <ButtonCircle title={t('media.audio.hiresTitle')} icon={<IconNote size="1.25em" />} background="dark" className={className} onClick={handleModal} />

      <Modal open={isModal} onClose={handleModal} title={t('media.audio.hiresTitle')} actions={actions} size="s">
        {isPurchased ? (
          <p className="fs_14">{hiresLabel(hires)}</p>
        ) : (
          <PurchaseWall kind="hires" title={hiresLabel(hires)} channel={channel} price={product.price} isClosed={isClosed} isReflecting={isReflecting} isCompact />
        )}
      </Modal>
    </>
  )
}
