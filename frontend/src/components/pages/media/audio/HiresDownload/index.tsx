import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getHires } from 'api/internal/media/common'
import { postPaymentProductCheckout } from 'api/internal/payment'
import { HiresOut } from 'api/schema/media'
import { ProductOut } from 'api/schema/payment'
import { FetchError, ProductStatus } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { hiresLabel } from 'utils/functions/media/audio'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ButtonCircle from 'components/parts/Button/Circle'
import IconNote from 'components/parts/Icon/Note'
import Modal from 'components/parts/Modal'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from './HiresDownload.module.scss'

interface Props {
  audioUlid: string
  hires: HiresOut
  product: ProductOut
  isPurchased: boolean
  className?: string
}

export default function HiresDownload(props: Props): React.JSX.Element {
  const { audioUlid, hires, product, isPurchased, className } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)

  const handleDownload = async () => {
    handleLoading(true)
    const ret = await getHires(audioUlid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    router.push(ret.value.url)
  }

  const handlePurchase = async () => {
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentProductCheckout({ productUlid: product.ulid, locale })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleModal }
  const download = { name: t('action.download'), color: 'blue' as const, loading, onClick: handleDownload }
  const purchase = { name: t('action.purchase'), color: 'purple' as const, loading, onClick: handlePurchase }
  const actions = isPurchased ? [download, cancel] : user.isActive && product.status === ProductStatus.OnSale ? [purchase, cancel] : [cancel]

  return (
    <>
      <ButtonCircle title={t('media.audio.hiresTitle')} icon={<IconNote size="1.25em" />} background="dark" className={className} onClick={handleModal} />

      <Modal open={isModal} onClose={handleModal} title={t('media.audio.hiresTitle')} actions={actions} size="s">
        <div className={style.content}>
          <p className={style.label}>{hiresLabel(hires)}</p>
          {!isPurchased && (
            <>
              <p className={style.price}>{formatPrice(product.price.amount, product.price.currency, i18n.language)}</p>
              {product.status === ProductStatus.Stopped && <p className={style.notice}>{t('media.saleClosed')}</p>}
              {product.status === ProductStatus.OnSale && !user.isActive && <LoginRequired />}
              <p className={style.notice}>{t('media.audio.hiresNotice')}</p>
            </>
          )}
        </div>
      </Modal>
    </>
  )
}
