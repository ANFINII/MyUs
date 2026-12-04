import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import IconClock from 'components/parts/Icon/Clock'
import IconDocument from 'components/parts/Icon/Document'
import IconFile from 'components/parts/Icon/File'
import IconGlobe from 'components/parts/Icon/Globe'
import IconGrid from 'components/parts/Icon/Grid'
import IconHistory from 'components/parts/Icon/History'
import IconHouse from 'components/parts/Icon/House'
import IconInfo from 'components/parts/Icon/Info'
import IconPerson from 'components/parts/Icon/Person'
import NavItem from 'components/parts/NavItem'
import style from './SideMenu.module.scss'

interface Props {
  open: boolean
  onClose: () => void
}

export default function SideMenu(props: Props): React.JSX.Element {
  const { open, onClose } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleClick = (url: string) => () => {
    router.push(url)
    onClose()
  }

  return (
    <aside className={cx(style.side_menu, open && style.active)}>
      <nav>
        <NavItem className={style.close} icon={<IconArrow size="1.5em" type="left" />} onClick={onClose}>
          <ExImage src="/favicon/myus-icon-round-15-192x192.png" alt="MyUs" size="30" />
        </NavItem>

        <ul>
          <NavItem label={t('sideMenu.home')} icon={<IconHouse size="1.5em" />} className={style.item} onClick={handleClick('/')} />
          <NavItem label={t('follow.followee')} icon={<IconPerson size="1.5em" type="check" />} className={style.item} onClick={handleClick('/menu/followee')} />
          <NavItem label={t('sideMenu.channel')} icon={<IconGrid size="1.5em" />} className={style.item} onClick={handleClick('/menu/channel')} />
          <NavItem label={t('sideMenu.watchLater')} icon={<IconClock size="1.5em" />} className={style.item} onClick={handleClick('/menu/watch-later')} />
          <NavItem label={t('sideMenu.watchHistory')} icon={<IconHistory size="1.5em" />} className={style.item} onClick={handleClick('/menu/watch-history')} />
        </ul>

        <ul className={style.footer}>
          <NavItem label={t('sideMenu.overview')} icon={<IconGlobe size="1.5em" />} className={style.item} onClick={handleClick('/menu/overview')} />
          <NavItem label={t('sideMenu.guide')} icon={<IconInfo size="1.5em" type="line" />} className={style.item} onClick={handleClick('/menu/guide')} />
          <NavItem label={t('sideMenu.userpolicy')} icon={<IconFile size="1.5em" type="earmark" />} className={style.item} onClick={handleClick('/menu/userpolicy')} />
          <NavItem label={t('sideMenu.privacy')} icon={<IconDocument size="1.5em" />} className={style.item} onClick={handleClick('/menu/privacy')} />
        </ul>
      </nav>
    </aside>
  )
}
