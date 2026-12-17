import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import IconAdvertise from 'components/parts/Icon/Advertise'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChannel from 'components/parts/Icon/Channel'
import IconChart from 'components/parts/Icon/Chart'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconCredit from 'components/parts/Icon/Credit'
import IconLayers from 'components/parts/Icon/Layers'
import IconPicture from 'components/parts/Icon/Picture'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconVideo from 'components/parts/Icon/Video'
import style from './Manage.module.scss'

export default function Manage(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  const menus = [
    { label: 'Video', icon: <IconVideo size="2em" />, path: 'video', description: t('manage.menu.video') },
    { label: 'Audio', icon: <IconAudio size="2em" />, path: 'audio', description: t('manage.menu.audio') },
    { label: 'Blog', icon: <IconBlog size="2em" />, path: 'blog', description: t('manage.menu.blog') },
    { label: 'Comic', icon: <IconComic size="2em" />, path: 'comic', description: t('manage.menu.comic') },
    { label: 'Picture', icon: <IconPicture size="2em" />, path: 'picture', description: t('manage.menu.picture') },
    { label: 'Chat', icon: <IconChat size="2em" />, path: 'chat', description: t('manage.menu.chat') },
    { label: 'Channel', icon: <IconChannel size="2em" />, path: 'channel', description: t('manage.menu.channel') },
    { label: 'Series', icon: <IconLayers size="2em" />, path: 'series', description: t('manage.menu.series') },
    { label: 'Playlist', icon: <IconPlaylist size="2em" />, path: 'playlist', description: t('manage.menu.playlist') },
    { label: 'Advertise', icon: <IconAdvertise size="2em" />, path: 'advertise', description: t('manage.menu.advertise') },
    { label: 'Purchase', icon: <IconCredit size="2em" />, path: 'purchase', description: t('manage.menu.purchase') },
    { label: 'Analytics', icon: <IconChart size="2em" />, path: 'analytics', description: t('manage.menu.analytics') },
  ]

  return (
    <Main title={t('manage.title')} type="table" isFooter={false}>
      <div className={style.grid}>
        {menus.map((menu) => (
          <button key={menu.label} type="button" className={style.card} onClick={() => router.push(`/manage/${menu.path}`)}>
            <div className={style.icon}>{menu.icon}</div>
            <span className={style.label}>{menu.label}</span>
            <span className={style.description}>{menu.description}</span>
          </button>
        ))}
      </div>
    </Main>
  )
}
