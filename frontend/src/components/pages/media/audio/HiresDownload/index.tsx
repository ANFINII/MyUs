import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Hires } from 'types/internal/media/output'
import { Product } from 'types/internal/payment'
import { getHiresUrl } from 'api/internal/media/download'
import { FetchError } from 'utils/constants/enum'
import { hiresLabel } from 'utils/functions/media/audio'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import ButtonCircle from 'components/parts/Button/Circle'
import IconNote from 'components/parts/Icon/Note'
import Modal from 'components/parts/Modal'
import Paywall from 'components/widgets/Paywall'
import style from './HiresDownload.module.scss'

interface Props {
  audioUlid: string
  hires: Hires
  product: Product
  isPurchased: boolean
  className?: string
}

export default function HiresDownload(props: Props): React.JSX.Element {
  const { audioUlid, hires, product, isPurchased, className } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)

  const handleDownload = async () => {
    handleLoading(true)
    const ret = await getHiresUrl(audioUlid)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    router.push(ret.value.url)
  }

  return (
    <>
      <ButtonCircle title={t('media.audio.hiresTitle')} icon={<IconNote size="1.25em" />} className={className} onClick={handleModal} />

      <Modal open={isModal} onClose={handleModal} title={t('media.audio.hiresTitle')} size="s">
        {isPurchased ? (
          <div className={style.download}>
            <p className={style.label}>{hiresLabel(hires)}</p>
            <Button color="green" name={t('media.audio.hiresDownload')} loading={loading} onClick={handleDownload} />
          </div>
        ) : (
          <Paywall title={t('media.audio.hiresTitle')} label={hiresLabel(hires)} notice={t('media.audio.hiresNotice')} product={product} className={style.paywall} />
        )}
      </Modal>
    </>
  )
}
