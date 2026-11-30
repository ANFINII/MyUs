import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Channel, SubscribeOut } from 'types/internal/channel'
import { postSubscribeChannel } from 'api/internal/channel'
import { FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import ProfileRemoveModal from 'components/widgets/Modal/ProfileRemove'
import style from './Subscribe.module.scss'

interface Props {
  isSubscribe: boolean
  disabled: boolean
  count: number
  channel: Channel
  onSubscribe: (data: SubscribeOut) => void
}

export default function SubscribeButton(props: Props): React.JSX.Element {
  const { isSubscribe, disabled, count, channel, onSubscribe } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isModal, setIsModal] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)

  const handleSubscribe = async () => {
    const ret = await postSubscribeChannel({ channelUlid: channel.ulid, isSubscribe: !isSubscribe })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    const data = ret.value
    onSubscribe(data)
    if (isModal) handleModal()
    handleToast(data.isSubscribe ? t('subscribe.subscribedToast') : t('subscribe.unsubscribedToast'), false)
  }

  return (
    <>
      {isSubscribe && <Button color="white" className={style.button} name={t('subscribe.subscribed')} onClick={handleModal} />}
      {!isSubscribe && <Button color="green" className={style.button} name={t('subscribe.subscribe')} disabled={disabled} onClick={handleSubscribe} />}
      <ProfileRemoveModal open={isModal} type="subscribe" avatar={channel.avatar} ulid={channel.owner.ulid} name={channel.name} count={count} onClose={handleModal} onAction={handleSubscribe} />
    </>
  )
}
