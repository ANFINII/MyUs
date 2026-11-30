import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatDetailOut } from 'types/internal/media/output'
import { ChatSound } from 'utils/constants/enum'
import ActionList from 'components/parts/Action/List'
import IconInfo from 'components/parts/Icon/Info'
import IconResize from 'components/parts/Icon/Resize'
import IconSound from 'components/parts/Icon/Sound'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetailOut
  sound: ChatSound
  onDrawer: () => void
  onContent: () => void
  onSound: (sound: ChatSound) => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, sound, onDrawer, onContent, onSound } = props

  const { t } = useTranslation()
  const soundRef = useRef<HTMLButtonElement>(null)
  const [isMenu, setIsMenu] = useState<boolean>(false)

  const handleMenu = () => setIsMenu(!isMenu)

  const soundItems = [
    { icon: <IconSound size="16" type="off" />, label: t('message.soundOff'), isActive: sound === ChatSound.Off, onClick: () => onSound(ChatSound.Off) },
    { icon: <IconSound size="16" />, label: t('message.soundAll'), isActive: sound === ChatSound.All, onClick: () => onSound(ChatSound.All) },
    { icon: <span>@</span>, label: t('message.soundMention'), isActive: sound === ChatSound.Mention, onClick: () => onSound(ChatSound.Mention) },
  ]

  return (
    <div className={style.chat_section_header}>
      <button type="button" className={style.drawer} title={t('message.chatList')} onClick={onDrawer}>
        <IconResize size="15" />
      </button>
      <h1 title={detail.title}>{detail.title}</h1>
      <div className={style.sound}>
        <button ref={soundRef} type="button" className={style.button} title={t('message.sound')} onClick={handleMenu}>
          <IconSound size="20" type={sound === ChatSound.Off ? 'off' : 'on'} />
        </button>
        <div className={style.sound_list}>
          <ActionList open={isMenu} onClose={handleMenu} size="l" triggerRef={soundRef} items={soundItems} />
        </div>
      </div>
      <button type="button" className={style.button} title={t('message.detail')} onClick={onContent}>
        <IconInfo size="20" type="line" />
      </button>
    </div>
  )
}
