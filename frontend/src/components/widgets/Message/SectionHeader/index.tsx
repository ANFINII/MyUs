import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import IconInfo from 'components/parts/Icon/Info'
import IconResize from 'components/parts/Icon/Resize'
import IconSound from 'components/parts/Icon/Sound'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetail
  isSound: boolean
  onDrawer: () => void
  onContent: () => void
  onSound: () => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, isSound, onDrawer, onContent, onSound } = props

  const { t } = useTranslation()

  return (
    <div className={style.chat_section_header}>
      <button type="button" className={style.drawer} title={t('message.chatList')} onClick={onDrawer}>
        <IconResize size="15" />
      </button>
      <h1 title={detail.title}>{detail.title}</h1>
      <button type="button" className={style.button} title={isSound ? t('message.soundOff') : t('message.soundOn')} onClick={onSound}>
        <IconSound size="20" type={isSound ? 'on' : 'off'} />
      </button>
      <button type="button" className={style.button} title={t('message.detail')} onClick={onContent}>
        <IconInfo size="20" type="line" />
      </button>
    </div>
  )
}
