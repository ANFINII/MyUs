import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import IconAudio from 'components/parts/Icon/Audio'
import IconBlog from 'components/parts/Icon/Blog'
import IconChat from 'components/parts/Icon/Chat'
import IconComic from 'components/parts/Icon/Comic'
import IconGrid from 'components/parts/Icon/Grid'
import IconPicture from 'components/parts/Icon/Picture'
import IconVideo from 'components/parts/Icon/Video'
import NavItem from 'components/parts/NavItem'
import style from './DropMenu.module.scss'

interface Props {
  open: boolean
  onClose: () => void
}

export default function DropMenuCloud(props: Props): React.JSX.Element {
  const { open, onClose } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleManage = () => {
    router.push('/manage')
    onClose()
  }

  const handleRouter = (media: string) => {
    router.push(`/manage/${media}/create`)
    onClose()
  }

  return (
    <nav className={cx(style.drop_menu, open && style.active)}>
      <ul>
        <NavItem className={style.item} label={t('cloudMenu.manage')} icon={<IconGrid size="1.5em" />} onClick={() => handleManage()} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Video' })} icon={<IconVideo size="1.5em" />} onClick={() => handleRouter('video')} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Audio' })} icon={<IconAudio size="1.5em" />} onClick={() => handleRouter('audio')} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Blog' })} icon={<IconBlog size="1.5em" />} onClick={() => handleRouter('blog')} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Comic' })} icon={<IconComic size="1.5em" />} onClick={() => handleRouter('comic')} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Picture' })} icon={<IconPicture size="1.5em" />} onClick={() => handleRouter('picture')} />
        <NavItem className={style.item} label={t('cloudMenu.upload', { media: 'Chat' })} icon={<IconChat size="1.5em" />} onClick={() => handleRouter('chat')} />
      </ul>
    </nav>
  )
}
