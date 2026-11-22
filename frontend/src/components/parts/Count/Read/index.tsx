import { useTranslation } from 'react-i18next'
import { formatCount } from 'utils/functions/media/common'
import IconCaret from 'components/parts/Icon/Caret'
import style from './Read.module.scss'

interface Props {
  read?: number
}

export default function CountRead(props: Props): React.JSX.Element {
  const { read } = props

  const { i18n } = useTranslation()

  return (
    <div className={style.count}>
      <div className={style.icon}>
        <IconCaret size="16" />
      </div>
      <span>{read === undefined ? '' : formatCount(read, i18n.language)}</span>
    </div>
  )
}
