import { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Option } from 'types/internal/common'
import { useRouter } from 'components/hooks/useRouter'
import Button from 'components/parts/Button'
import SelectBox from 'components/parts/Input/SelectBox'
import style from './Header.module.scss'

interface Props {
  ulid?: string
  options?: Option[]
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void
  children?: React.ReactNode
}

export default function ManageHeader(props: Props): React.JSX.Element {
  const { ulid = '', options, onChange, children } = props

  const router = useRouter()
  const { t } = useTranslation()

  return (
    <div className={style.header}>
      {children}
      <Button color="blue" size="s" name={t('manage.title')} onClick={() => router.push('/manage')} />
      {options && onChange && <SelectBox value={ulid} options={options} className={style.select_box} size="s" onChange={onChange} />}
    </div>
  )
}
