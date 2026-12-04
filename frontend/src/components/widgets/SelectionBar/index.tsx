import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Button from 'components/parts/Button'
import DeleteModal from 'components/widgets/Modal/Delete'
import style from './SelectionBar.module.scss'

interface Props {
  count: number
  loading?: boolean
  deleteName?: string
  onClear: () => void
  onDelete?: () => Promise<boolean>
  children?: React.ReactNode
}

export default function SelectionBar(props: Props): React.JSX.Element {
  const { count, loading = false, deleteName, onClear, onDelete, children } = props

  const { t } = useTranslation()
  const [isModal, setIsModal] = useState<boolean>(false)

  const name = deleteName ?? t('manage.header.delete')

  const handleModal = () => setIsModal(!isModal)

  const handleDelete = async () => {
    if (!onDelete) return
    const isDone = await onDelete()
    if (isDone) setIsModal(false)
  }

  return (
    <>
      {count > 0 && (
        <div className={style.selection_bar}>
          <div className={style.left}>
            <button type="button" className={style.clear} onClick={onClear}>
              {t('manage.header.clear')}
            </button>
            <span className={style.count}>{t('manage.header.selected', { count })}</span>
          </div>
          <div className={style.right}>
            {children}
            {onDelete && <Button color="red" size="s" name={name} onClick={handleModal} />}
          </div>
        </div>
      )}
      {onDelete && (
        <DeleteModal
          open={isModal}
          title={t('manage.deleteModal.title', { name })}
          content={t('manage.deleteModal.content', { count, name })}
          actionName={name}
          loading={loading}
          onClose={handleModal}
          onAction={handleDelete}
        />
      )}
    </>
  )
}
