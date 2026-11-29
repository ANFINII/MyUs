import { useTranslation } from 'react-i18next'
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

  const { t } = useTranslation()

  return (
    <div className={style.mention_list}>
      <div className={style.head}>{t('message.mention.title')}</div>
      <ul className={style.items}>
        {users.map((u, i) => (
          <li key={u.ulid}>
            <button type="button" className={cx(style.item, i === index && style.active)} onMouseDown={(e) => e.preventDefault()} onClick={() => onSelect(u)}>
              <Avatar src={u.avatar} size="22" className={style.avatar} />
              <span className={style.name}>{u.nickname}</span>
              <span className={style.sub}>{u.isOwner ? t('message.mention.owner') : t('message.mention.member')}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={style.foot}>{t('message.mention.hint')}</div>
    </div>
  )
}
