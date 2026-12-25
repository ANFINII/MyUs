import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconPicture from 'components/parts/Icon/Picture'
import IconSideBar from 'components/parts/Icon/SideBar'
import IconVideo from 'components/parts/Icon/Video'
import SideBarItem from './SideBarItem'
import style from './SideBar.module.scss'

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function SideBar(props: Props): React.JSX.Element {
  const { isOpen, onClose } = props

  const router = useRouter()
  const { t } = useTranslation()

  const isActive = (path: string) => router.pathname === path || router.pathname.startsWith(`${path}/`)
  const handleRouter = (path: string) => () => router.push(path)

  const sideBarItems = [
    { path: '/media/video', label: 'Video', icon: <IconVideo size="24" /> },
    { path: '/media/audio', label: 'Audio', icon: <IconAudio size="24" /> },
    { path: '/media/blog', label: 'Blog', icon: <IconBlog size="24" /> },
    { path: '/media/comic', label: 'Comic', icon: <IconComic size="24" /> },
    { path: '/media/picture', label: 'Picture', icon: <IconPicture size="24" /> },
    { path: '/media/chat', label: 'Chat', icon: <IconChat size="24" /> },
  ]

  return (
    <aside className={cx(style.sidebar, !isOpen && style.hidden)}>
      <nav>
        <ul>
          {sideBarItems.map((item) => (
            <SideBarItem
              key={item.path}
              label={item.label}
              icon={item.icon}
              className={cx(style.sidebar_color, isActive(item.path) && style.active)}
              onClick={handleRouter(item.path)}
            />
          ))}
        </ul>
      </nav>
      <button type="button" title={t('sideMenu.sidebarHide')} aria-label={t('sideMenu.sidebarHide')} className={style.toggle} onClick={onClose}>
        <IconSideBar size="24" />
      </button>
    </aside>
  )
}
