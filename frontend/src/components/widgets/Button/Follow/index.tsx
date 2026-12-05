import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postFollow } from 'api/internal/user'
import { FollowOut } from 'api/schema/user/follow'
import { FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import RemoveModal from 'components/widgets/Modal/Remove'
import style from './Follow.module.scss'

interface Props {
  isFollow: boolean
  disabled: boolean
  ulid: string
  avatar: string
  nickname: string
  followerCount: number
  onFollow: (data: FollowOut) => void
}

export default function FollowButton(props: Props): React.JSX.Element {
  const { isFollow, disabled, ulid, avatar, nickname, followerCount, onFollow } = props

  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isModal, setIsModal] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)

  const handleFollow = async () => {
    const ret = await postFollow({ ulid, isFollow: !isFollow })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    onFollow(ret.value)
    if (isModal) handleModal()
  }

  return (
    <>
      {isFollow && <Button color="white" className={style.button} name={t('follow.followed')} onClick={handleModal} />}
      {!isFollow && <Button color="green" className={style.button} name={t('follow.follow')} disabled={disabled} onClick={handleFollow} />}
      <RemoveModal open={isModal} type="follow" avatar={avatar} ulid={ulid} name={nickname} count={followerCount} onClose={handleModal} onAction={handleFollow} />
    </>
  )
}
