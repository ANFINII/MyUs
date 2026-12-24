import { useTranslation } from 'react-i18next'
import Modal from 'components/parts/Modal'

interface Props {
  open: boolean
  isEdit: boolean
  loading?: boolean
  onClose: () => void
  onAction: () => void
}

export default function SaleOffModal(props: Props): React.JSX.Element {
  const { open, isEdit, loading, onClose, onAction } = props

  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('modal.saleOff.title')}
      actions={[
        { name: isEdit ? t('modal.saleOff.save') : t('modal.saleOff.create'), color: 'red', loading, onClick: onAction },
        { name: t('action.cancel'), color: 'white', onClick: onClose },
      ]}
    >
      <div>{t('modal.saleOff.confirm')}</div>
      <div>{t('modal.saleOff.hint')}</div>
    </Modal>
  )
}
