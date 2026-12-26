import Avatar from 'components/parts/Avatar'
import Card from 'components/parts/Card'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import style from './Profile.module.scss'

interface Props {
  href: string
  avatar: string
  name: string
  counts: string[]
  description: string
}

export default function ProfileCard(props: Props): React.JSX.Element {
  const { href, avatar, name, counts, description } = props

  return (
    <Card className={style.card}>
      <Link href={href} className={style.box}>
        <HStack gap="6">
          <Avatar src={avatar} title={name} size="50" color="grey" className={style.image} />
          <div className={style.info}>
            <span title={name} className={style.name}>
              {name}
            </span>
            <div className={style.counts}>
              {counts.map((count) => (
                <span key={count}>{count}</span>
              ))}
            </div>
          </div>
        </HStack>
        <div className={style.description}>{description}</div>
      </Link>
    </Card>
  )
}
