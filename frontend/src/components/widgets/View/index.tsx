import { ComponentProps } from 'react'
import cx from 'utils/functions/cx'
import IconCaret from 'components/parts/Icon/Caret'
import VStack from 'components/parts/Stack/Vertical'
import style from './View.module.scss'

interface Props {
  isView: boolean
  onView: () => void
  size?: 's' | 'm' | 'l'
  color?: 'light' | 'grey'
  gap?: ComponentProps<typeof VStack>['gap']
  content: string
  children?: React.ReactNode
}

export default function View(props: Props): React.JSX.Element {
  const { isView, onView, size = 'm', color = 'light', gap = '2', content, children } = props

  const label = (
    <label className={cx(style.view, isView && style.active, style[size], style[color])} onClick={onView}>
      <div className={style.icon}>
        <IconCaret size="16" type={isView ? 'down' : 'right'} />
      </div>
      <p className="us_none">{content}</p>
    </label>
  )

  if (children === undefined) return label

  return (
    <VStack gap={gap}>
      {label}
      {children}
    </VStack>
  )
}
