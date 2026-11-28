import { MentionUser } from 'types/internal/message'
import cx from 'utils/functions/cx'
import Avatar from 'components/parts/Avatar'
import style from './MentionList.module.scss'

interface Props {
  users: MentionUser[]
  index: number
  onSelect: (user: MentionUser) => void
}

export default function MentionList(props: Props): React.JSX.Element {
  const { users, index, onSelect } = props

  return (
    <ul className={style.mention_list}>
      {users.map((u, i) => (
        <li key={u.ulid}>
          <button type="button" className={cx(style.item, i === index && style.active)} onMouseDown={(e) => e.preventDefault()} onClick={() => onSelect(u)}>
            <Avatar src={u.avatar} size="20" />
            <span className={style.name}>{u.nickname}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
