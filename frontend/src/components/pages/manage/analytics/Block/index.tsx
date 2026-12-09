import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import ButtonExpand from 'components/parts/Button/Expand'
import style from '../Analytics.module.scss'

interface Props {
  children: React.ReactNode
  isOpen: boolean
  onToggle: () => void
}

export default function AnalyticsBlock(props: Props): React.JSX.Element {
  const { children, isOpen, onToggle } = props

  const { t } = useTranslation()

  return (
    <div className={cx(style.block, !isOpen && style.folded)}>
      {children}
      <ButtonExpand title={isOpen ? t('action.collapse') : t('action.expand')} isExpand={isOpen} isAccordion className={style.block_fold} onClick={onToggle} />
    </div>
  )
}
