import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getHiresDownloadUrl } from 'api/internal/media/common'
import { HiresOut } from 'api/schema/media'
import { FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { hiresLabel } from 'utils/functions/media/audio'
import { useAudioPlayer } from 'components/hooks/useAudioPlayer'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import ButtonCircle from 'components/parts/Button/Circle'
import IconHires from 'components/parts/Icon/Hires'
import IconNote from 'components/parts/Icon/Note'
import Modal from 'components/parts/Modal'

interface Props {
  audioUlid: string
  hires: HiresOut
  isPurchased: boolean
  className?: string
  activeClassName?: string
}

export default function Hires(props: Props): React.JSX.Element {
  const { audioUlid, hires, isPurchased, className, activeClassName } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { isHires, toggleHires } = useAudioPlayer()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)

  const isActive = isPurchased && isHires

  const handleModal = () => setIsModal(!isModal)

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

  return (
    <>
      <ButtonCircle
        title={t('player.hires')}
        icon={<IconHires size="22" />}
        background="dark"
        className={cx(className, isActive && activeClassName)}
        isPressed={isPurchased ? isHires : undefined}
        disabled={!isPurchased}
        onClick={toggleHires}
      />
      {isPurchased && <ButtonCircle title={t('media.audio.hiresTitle')} icon={<IconNote size="1.25em" />} background="dark" className={className} onClick={handleModal} />}

      <Modal open={isModal} onClose={handleModal} title={t('media.audio.hiresTitle')} actions={[download, cancel]} size="s">
        <p className="fs_14">{hiresLabel(hires)}</p>
      </Modal>
    </>
  )
}
