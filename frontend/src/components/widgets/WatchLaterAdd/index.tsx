import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postWatchLater } from 'api/internal/media/watchLater'
import { FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import ButtonCircle from 'components/parts/Button/Circle'
import IconCheck from 'components/parts/Icon/Check'
import IconPlus from 'components/parts/Icon/Plus'

interface Props {
  videoUlid: string
  isWatchLater: boolean
  className?: string
}

export default function WatchLaterAdd(props: Props): React.JSX.Element {
  const { videoUlid, isWatchLater: initWatchLater, className } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const [isWatchLater, setIsWatchLater] = useState<boolean>(initWatchLater)

  const handleWatchLater = async () => {
    if (!user.isActive) return handleToast(t('status.loginRequired'), true)
    const ret = await postWatchLater({ videoUlid, isWatchLater: !isWatchLater })
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setIsWatchLater(data.isWatchLater)
    handleToast(data.isWatchLater ? t('watchLater.addedToast') : t('watchLater.removedToast'), false)
  }

  return (
    <ButtonCircle
      title={isWatchLater ? t('watchLater.remove') : t('watchLater.add')}
      icon={isWatchLater ? <IconCheck size="1.25em" /> : <IconPlus size="1.25em" />}
      className={className}
      onClick={handleWatchLater}
    />
  )
}
