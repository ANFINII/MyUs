import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconPicture from 'components/parts/Icon/Picture'
import IconVideo from 'components/parts/Icon/Video'
import SideBarItem from './SideBarItem'
import style from './SideBar.module.scss'

export default function SideBar(): React.JSX.Element {
  const router = useRouter()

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
    <aside className={style.sidebar}>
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
    </aside>
  )
}
