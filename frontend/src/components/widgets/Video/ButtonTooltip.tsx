import { Tooltip } from '@videojs/react'
import style from './Video.module.scss'

interface Props {
  children: React.ReactElement
}

export default function VideoButtonTooltip(props: Props): React.JSX.Element {
  const { children } = props

  return (
    <Tooltip.Root side="top">
      <Tooltip.Trigger render={children} />
      <Tooltip.Popup className={style.tooltip}>
        <Tooltip.Label />
        <Tooltip.Shortcut className={style.tooltip_key} />
      </Tooltip.Popup>
    </Tooltip.Root>
  )
}
