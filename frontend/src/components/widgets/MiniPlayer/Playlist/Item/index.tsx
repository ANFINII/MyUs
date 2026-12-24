import cx from 'utils/functions/cx'
import IconHires from 'components/parts/Icon/Hires'
import style from './Item.module.scss'

interface Props {
  type: 'playlist' | 'audio'
  name: string
  sub: string
  isCurrent: boolean
  isHires?: boolean
  isHiresPlaying?: boolean
  disabled?: boolean
  thumbnail?: React.ReactNode
  number?: number
  onClick: () => void
}

export default function MiniPlayerPlaylistItem(props: Props): React.JSX.Element {
  const { type, name, sub, isCurrent, isHires = false, isHiresPlaying = false, disabled = false, thumbnail, number, onClick } = props

  return (
    <button type="button" className={cx(style.item, style[type], isCurrent && style.current)} disabled={disabled} onClick={onClick}>
      {type === 'playlist' && <div className={style.thumbnail}>{thumbnail}</div>}
      {type === 'audio' &&
        (isCurrent ? (
          <span className={style.equalizer}>
            <i />
            <i />
            <i />
          </span>
        ) : (
          <span className={style.number}>{number}</span>
        ))}
      <div className={style.text}>
        <span className={style.name}>{name}</span>
        <span className={style.sub}>{sub}</span>
      </div>
      {isHires && <IconHires size="16" type="fill" className={cx(style.hires, isHiresPlaying && style.playing)} />}
    </button>
  )
}
