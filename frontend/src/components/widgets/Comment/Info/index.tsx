import { AuthorOut } from 'api/schema/user/user'
import { useDatetime } from 'components/hooks/useDatetime'
import style from './Info.module.scss'

interface Props {
  comment: {
    author: AuthorOut
    createdAt: Date
    text: string
  }
}

export default function CommentInfo(props: Props): React.JSX.Element {
  const { comment } = props
  const { author, createdAt, text } = comment

  const { formatDatetime } = useDatetime()

  return (
    <div className={style.comment_info}>
      <div className={style.name}>
        <span className="mr_4">{author.nickname}</span>
        <time>{formatDatetime(createdAt)}</time>
      </div>
      <p className={style.text}>{text}</p>
    </div>
  )
}
