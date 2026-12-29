import IconBell from 'components/parts/Icon/Bell'
import style from './NoticeBell.module.scss'

interface Props {
  isAlert: boolean
}

export default function NoticeBell(props: Props): React.JSX.Element {
  const { isAlert } = props

  return (
    <span className={style.notice_bell}>
      <IconBell size="1.5em" />
      {isAlert && <span className={style.dot} />}
    </span>
  )
}
