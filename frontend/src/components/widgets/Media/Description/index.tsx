import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import ButtonExpand from 'components/parts/Button/Expand'
import style from './Description.module.scss'

interface Props {
  content: string
  isExpand: boolean
  title?: string
  className?: string
  onExpand: () => void
}

export default function MediaDescription(props: Props): React.JSX.Element {
  const { content, isExpand, title, className, onExpand } = props

  const { t } = useTranslation()

  return (
    <div className={cx(style.description, isExpand && style.expand, className)}>
      <div className={style.header}>
        <span className={style.title}>{title ?? t('manage.form.content')}</span>
        <ButtonExpand title={isExpand ? t('action.collapse') : t('action.expand')} size="l" isExpand={isExpand} background="gray" onClick={onExpand} />
      </div>
      <div className={style.body}>
        <p className={style.content}>{content}</p>
      </div>
    </div>
  )
}
