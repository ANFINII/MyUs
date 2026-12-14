import { useDatetime } from 'components/hooks/useDatetime'
import Card from 'components/parts/Card'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import CardName from 'components/widgets/Card/Name'
import CardTitle from 'components/widgets/Card/Title'
import style from './Collection.module.scss'

interface Props {
  href: string
  thumbnail: string
  icon?: React.ReactNode
  count: string
  title: string
  sub: string
  updatedAt: Date
}

export default function CollectionCard(props: Props): React.JSX.Element {
  const { href, thumbnail, icon, count, title, sub, updatedAt } = props

  const { formatTimeAgo } = useDatetime()

  return (
    <Card className={style.card}>
      <Link href={href} className={style.link}>
        <div className={style.thumbnail_box}>
          {!thumbnail && icon ? <span className={style.icon}>{icon}</span> : <ExImage src={thumbnail} width="312" height="176" className={style.thumbnail} />}
          <span className={style.count}>{count}</span>
        </div>
        <div className={style.content}>
          <CardTitle title={title} />
          <CardName title={sub}>{sub || '\u00a0'}</CardName>
          <div className={style.stats}>
            <span>{count}</span>
            <time className={style.time}>{formatTimeAgo(updatedAt)}</time>
          </div>
        </div>
      </Link>
    </Card>
  )
}
