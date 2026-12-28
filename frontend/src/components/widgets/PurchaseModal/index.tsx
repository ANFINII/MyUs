import Modal from 'components/parts/Modal'
import PurchaseWall from 'components/widgets/PurchaseWall'
import style from './PurchaseModal.module.scss'

interface Props extends React.ComponentProps<typeof PurchaseWall> {
  open: boolean
  onClose: () => void
}

export default function PurchaseModal(props: Props): React.JSX.Element {
  const { open, onClose, ...wall } = props

  return (
    <Modal open={open} onClose={onClose} title={wall.title} className={style.purchase} isBare>
      <PurchaseWall {...wall} />
    </Modal>
  )
}
