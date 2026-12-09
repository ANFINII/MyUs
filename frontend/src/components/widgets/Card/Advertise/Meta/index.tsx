import cx from 'utils/functions/cx'
import CountStat from 'components/parts/Count/Stat'
import CardName from 'components/widgets/Card/Name'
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
      {name !== '' && <CardName>{name}</CardName>}
      <CountStat type="view" count={viewCount} />
    </div>
  )
}
