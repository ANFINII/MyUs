import cx from 'utils/functions/cx'
import CountStat from 'components/parts/Count/Stat'
import style from './Meta.module.scss'

interface Props {
  name: string
  viewCount: number
  className?: string
}

export default function AdvertiseMeta(props: Props): React.JSX.Element {
  const { name, viewCount, className } = props

  return (
    <div className={cx(style.meta, className)}>
      {name !== '' && <div className={style.name}>{name}</div>}
      <CountStat type="view" count={viewCount} />
    </div>
  )
}
