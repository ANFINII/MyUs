import { useTranslation } from 'react-i18next'
import Modal from 'components/parts/Modal'
import ProfileInfo from 'components/widgets/ProfileInfo'

interface Props {
  open: boolean
  type: 'follow' | 'subscribe'
  avatar: string
  ulid: string
  name: string
  count: number
  loading?: boolean
  onClose: () => void
  onAction: () => void
}

export default function ProfileRemoveModal(props: Props): React.JSX.Element {
  const { open, type, avatar, ulid, name, count, loading, onClose, onAction } = props

  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t(`modal.${type}Remove.title`)}
      actions={[
        { name: t(`modal.${type}Remove.action`), color: 'red', loading, onClick: onAction },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <div className="mb_8">{t(`modal.${type}Remove.confirm`)}</div>
      <ProfileInfo avatar={avatar} ulid={ulid} name={name} countLabel={t(`modal.${type}Remove.count`)} count={count} />
    </Modal>
  )
}
