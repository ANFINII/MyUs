import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import IconAdvertise from 'components/parts/Icon/Advertise'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconList from 'components/parts/Icon/List'
import IconPicture from 'components/parts/Icon/Picture'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconVideo from 'components/parts/Icon/Video'
import style from './Manage.module.scss'

const menus = [
  { label: 'Video', icon: <IconVideo size="2em" />, path: 'video' },
  { label: 'Audio', icon: <IconAudio size="2em" />, path: 'audio' },
  { label: 'Blog', icon: <IconBlog size="2em" />, path: 'blog' },
  { label: 'Comic', icon: <IconComic size="2em" />, path: 'comic' },
  { label: 'Picture', icon: <IconPicture size="2em" />, path: 'picture' },
  { label: 'Chat', icon: <IconChat size="2em" />, path: 'chat' },
  { label: 'Series', icon: <IconList size="2em" />, path: 'series' },
  { label: 'Playlist', icon: <IconPlaylist size="2em" />, path: 'playlist' },
  { label: 'Advertise', icon: <IconAdvertise size="2em" />, path: 'advertise' },
] as const

export default function Manage(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  return (
    <Main title={t('manage.title')} type="table" isFooter={false}>
      <div className={style.grid}>
        {menus.map((menu) => (
          <button key={menu.label} type="button" className={style.card} onClick={() => router.push(`/manage/${menu.path}`)}>
            <div className={style.icon}>{menu.icon}</div>
            <span className={style.label}>{menu.label}</span>
            <span className={style.description}>{t(`manage.menu.${menu.path}`)}</span>
          </button>
        ))}
      </div>
    </Main>
  )
}
