import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import ButtonExpand from 'components/parts/Button/Expand'
import style from './MembershipIntro.module.scss'

const INTRO_LINE_MAX = 4
const INTRO_LENGTH_MAX = 120

interface Props {
  text: string
  isFull?: boolean
  className?: string
}

export default function MembershipIntro(props: Props): React.JSX.Element {
  const { text, isFull = false, className } = props

  const { t } = useTranslation()
  const [isExpand, setIsExpand] = useState<boolean>(false)

  const isLong = !isFull && (text.length > INTRO_LENGTH_MAX || text.split('\n').length > INTRO_LINE_MAX)
  const handleExpand = () => setIsExpand(!isExpand)

  return (
    <div className={cx(style.intro, className)}>
      <p className={cx(style.text, !isFull && !isExpand && style.clamp)}>{text}</p>
      {isLong && <ButtonExpand title={isExpand ? t('action.collapse') : t('action.expand')} size="s" isExpand={isExpand} isAccordion onClick={handleExpand} />}
    </div>
  )
}
