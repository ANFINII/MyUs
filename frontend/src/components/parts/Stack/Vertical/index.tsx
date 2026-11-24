import { StackGap } from 'types/internal/common'
import cx from 'utils/functions/cx'
import style from './Vertical.module.scss'

interface Props {
  align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch'
  gap?: StackGap
  full?: boolean
  wrap?: boolean
  className?: string
  children: React.ReactNode
}

export default function VStack(props: Props): React.JSX.Element {
  const { align = 'stretch', gap = '0', full, wrap = false, className, children } = props

  return (
    <div className={cx(style.vertical, style[align], full && style.full, wrap && style.wrap, style[`gap_${gap.replace('.', '_')}`], className)}>
      {children}
    </div>
  )
}
