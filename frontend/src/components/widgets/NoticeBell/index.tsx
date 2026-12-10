import IconBell from 'components/parts/Icon/Bell'
import IconExclamation from 'components/parts/Icon/Exclamation'
import style from './NoticeBell.module.scss'

interface Props {
  isAlert: boolean
}

export default function NoticeBell(props: Props): React.JSX.Element {
  const { isAlert } = props

  return (
    <span className={style.notice_bell}>
      <IconBell size="1.5em" />
      {isAlert && <IconExclamation size="1.25em" className={style.exclamation} />}
    </span>
  )
}
