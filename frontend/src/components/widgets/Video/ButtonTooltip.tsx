import { Tooltip } from '@videojs/react'
import style from './Video.module.scss'

interface Props {
  label?: string
  shortcut?: string
  children: React.ReactElement
}

export default function VideoButtonTooltip(props: Props): React.JSX.Element {
  const { label, shortcut, children } = props

  return (
    <Tooltip.Root side="top">
      <Tooltip.Trigger render={children} />
      <Tooltip.Popup className={style.tooltip}>
        <Tooltip.Label className={style.tooltip_label}>{label}</Tooltip.Label>
        <Tooltip.Shortcut className={style.tooltip_key}>{shortcut}</Tooltip.Shortcut>
      </Tooltip.Popup>
    </Tooltip.Root>
  )
}
