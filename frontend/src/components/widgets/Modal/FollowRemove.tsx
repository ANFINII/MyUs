import { useTranslation } from 'react-i18next'
import Modal from 'components/parts/Modal'
import ProfileInfo from 'components/widgets/ProfileInfo'

interface Props {
  open: boolean
  onClose: () => void
  onAction: () => void
  loading?: boolean
  avatar: string
  ulid: string
  nickname: string
  followerCount: number
}

export default function FollowRemoveModal(props: Props): React.JSX.Element {
  const { open, onClose, onAction, loading, avatar, ulid, nickname, followerCount } = props

  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modal.followRemove.title')}
      actions={[
        { name: t('modal.followRemove.action'), color: 'red', loading, onClick: onAction },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <div className="mb_8">{t('modal.followRemove.confirm')}</div>
      <ProfileInfo avatar={avatar} ulid={ulid} name={nickname} countLabel={t('modal.followRemove.followers')} count={followerCount} />
    </Modal>
  )
}
