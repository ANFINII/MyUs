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
import cx from 'utils/functions/cx'
import { hiresLabel } from 'utils/functions/media/audio'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { usePayment } from 'components/hooks/usePayment'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import ButtonCircle from 'components/parts/Button/Circle'
import IconHires from 'components/parts/Icon/Hires'
import IconNote from 'components/parts/Icon/Note'
import Modal from 'components/parts/Modal'
import PurchaseModal from 'components/widgets/PurchaseModal'

interface Props {
  audioUlid: string
  title: string
  hires: HiresOut
  channel: ChannelOut
  product: ProductOut
  isPurchased: boolean
  className?: string
  activeClassName?: string
}

export default function Hires(props: Props): React.JSX.Element {
  const { audioUlid, title, hires, channel, product, isPurchased, className, activeClassName } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { loading, handleLoading, handlePayment } = usePayment()
  const { handleToast } = useToast()
  const { isHires, toggleHires } = useAudioPlayer()
  const isReflecting = useReflect(router.query.paid === product.ulid && !isPurchased, queryKeys.mediaAudioAll)
  const [isPurchaseModal, setIsPurchaseModal] = useState<boolean>(router.query.paid === product.ulid)
  const [isDownloadModal, setIsDownloadModal] = useState<boolean>(false)

  const isClosed = product.status === ProductStatus.Stopped

  const handleLogin = () => router.push('/account/login')
  const handlePurchaseModal = () => setIsPurchaseModal(!isPurchaseModal)
  const handleDownloadModal = () => setIsDownloadModal(!isDownloadModal)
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

  const isActive = isPurchased && isHires
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleDownloadModal }
  const download = { name: t('action.download'), color: 'blue' as const, loading, onClick: handleDownload }

  const button = user.isActive ? (
    <Button name={t('action.purchase')} color="purple" loading={loading} onClick={handlePurchase} />
  ) : (
    <Button name={t('status.login')} color="blue" onClick={handleLogin} />
  )

  return (
    <>
      <ButtonCircle
        title={t('player.hires')}
        icon={<IconHires size="22" />}
        background="dark"
        className={cx(className, isActive && activeClassName)}
        isPressed={isPurchased ? isHires : undefined}
        onClick={isPurchased ? toggleHires : handlePurchaseModal}
      />
      {isPurchased && <ButtonCircle title={t('media.audio.hiresTitle')} icon={<IconNote size="1.25em" />} background="dark" className={className} onClick={handleDownloadModal} />}

      {isPurchased ? (
        <Modal open={isDownloadModal} onClose={handleDownloadModal} title={t('media.audio.hiresTitle')} actions={[download, cancel]} size="s">
          <p className="fs_14">{hiresLabel(hires)}</p>
        </Modal>
      ) : (
        <PurchaseModal
          open={isPurchaseModal}
          onClose={handlePurchaseModal}
          kind="hires"
          title={title}
          labels={[t('media.audio.hiresLabel', { label: hiresLabel(hires) })]}
          channel={channel}
          price={product.price}
          isClosed={isClosed}
          isReflecting={isReflecting}
          button={button}
        />
      )}
    </>
  )
}
