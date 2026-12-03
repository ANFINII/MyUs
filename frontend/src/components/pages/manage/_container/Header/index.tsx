import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Option } from 'types/internal/common'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import SelectBox from 'components/parts/Input/SelectBox'
import DeleteModal from 'components/widgets/Modal/Delete'
import style from './Header.module.scss'

interface DeleteText {
  name: string
  title: string
  content: string
}

interface Props {
  count?: number
  ulid?: string
  options?: Option[]
  loading?: boolean
  selectedAction?: React.ReactNode
  deleteText?: DeleteText
  onDelete?: () => Promise<boolean>
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void
  children?: React.ReactNode
}

export default function ManageHeader(props: Props): React.JSX.Element {
  const { count = 0, ulid = '', options, loading = false, selectedAction, deleteText, onDelete, onChange, children } = props

  const router = useRouter()
  const { t } = useTranslation()
  const [isModal, setIsModal] = useState<boolean>(false)

  const handleModal = () => setIsModal(!isModal)

  const handleDelete = async () => {
    if (!onDelete) return
    const isDone = await onDelete()
    if (isDone) setIsModal(false)
  }

  return (
    <div className={style.header}>
      {count > 0 && onDelete && (
        <>
          <span className={style.count}>{t('manage.header.selected', { count })}</span>
          <Button color="red" size="s" name={deleteText?.name ?? t('manage.header.delete')} onClick={handleModal} />
          {selectedAction}
        </>
      )}
      <Button color="blue" size="s" name={t('manage.title')} onClick={() => router.push('/manage')} />
      {children}
      {options && onChange && <SelectBox value={ulid} options={options} className={style.select_box} size="s" onChange={onChange} />}
      {onDelete && (
        <DeleteModal
          open={isModal}
          title={deleteText?.title ?? t('manage.deleteModal.title')}
          content={deleteText?.content ?? t('manage.deleteModal.content', { count })}
          actionName={deleteText?.name}
          loading={loading}
          onClose={handleModal}
          onAction={handleDelete}
        />
      )}
    </div>
  )
}
