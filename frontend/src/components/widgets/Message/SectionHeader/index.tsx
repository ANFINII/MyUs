import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import IconInfo from 'components/parts/Icon/Info'
import IconResize from 'components/parts/Icon/Resize'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetail
  onDrawer: () => void
  onContent: () => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, onDrawer, onContent } = props

  const { t } = useTranslation()

  return (
    <div className={style.chat_section_header}>
      <button type="button" className={style.drawer} title={t('message.chatList')} onClick={onDrawer}>
        <IconResize size="15" />
      </button>
      <h1 title={detail.title}>{detail.title}</h1>
      <button type="button" className={style.detail} title={t('message.detail')} onClick={onContent}>
        <IconInfo size="20" type="line" />
      </button>
    </div>
  )
}
