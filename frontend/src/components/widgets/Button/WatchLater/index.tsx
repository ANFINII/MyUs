import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { WatchLaterOut } from 'types/internal/media/output'
import { postWatchLater } from 'api/internal/media/watchLater'
import { FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import IconClock from 'components/parts/Icon/Clock'

interface Props {
  isWatchLater: boolean
  disabled: boolean
  videoUlid: string
  onWatchLater: (data: WatchLaterOut) => void
}

export default function WatchLaterButton(props: Props): React.JSX.Element {
  const { isWatchLater, disabled, videoUlid, onWatchLater } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()

  const handleWatchLater = async () => {
    const ret = await postWatchLater({ videoUlid, isWatchLater: !isWatchLater })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    const data = ret.value
    onWatchLater(data)
    handleToast(data.isWatchLater ? t('watchLater.addedToast') : t('watchLater.removedToast'), false)
  }

  return <Button name={isWatchLater ? t('watchLater.remove') : t('watchLater.add')} size="s" icon={<IconClock size="1em" />} disabled={disabled} onClick={handleWatchLater} />
}
