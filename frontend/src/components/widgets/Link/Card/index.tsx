import cx from 'utils/functions/cx'
import Badge from 'components/parts/Badge'
import ButtonClose from 'components/parts/Button/Close'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import style from './Card.module.scss'

interface Props {
  href: string
  title: string
  sub?: React.ReactNode
  badge?: string
  thumbnail?: string
  icon?: React.ReactNode
  isMessage?: boolean
  isExternal?: boolean
  isDisabled?: boolean
  isLarge?: boolean
  onRemove?: () => void
}

export default function LinkCard(props: Props): React.JSX.Element {
  const { href, title, sub, badge, thumbnail, icon, isMessage = false, isExternal = false, isDisabled = false, isLarge = false, onRemove } = props

  return (
    <div className={cx(style.wrap, isLarge && style.large)}>
      <Link href={href} className={cx(style.card, isMessage && style.message, isDisabled && style.disabled, onRemove && style.removable)} isNewTab={isExternal}>
        {!isMessage && (
          <span className={cx(style.thumb, !thumbnail && style.none, isExternal && style.external)}>
            {thumbnail ? (
              <>
                <ExImage src={thumbnail} className={style.bg} />
                <ExImage src={thumbnail} className={style.image} />
              </>
            ) : (
              icon
            )}
            {badge && <Badge label={badge} color="dark" size="s" isClear className={style.badge} />}
          </span>
        )}
        <span className={style.body}>
          <span className={style.title}>{title}</span>
          <span className={style.sub}>{sub}</span>
        </span>
      </Link>
      {onRemove && <ButtonClose className={style.remove} onClick={onRemove} />}
    </div>
  )
}
