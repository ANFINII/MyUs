import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import ExImage from 'components/parts/ExImage'
import IconArrow from 'components/parts/Icon/Arrow'
import IconClock from 'components/parts/Icon/Clock'
import IconDocument from 'components/parts/Icon/Document'
import IconGlobe from 'components/parts/Icon/Globe'
import IconGrid from 'components/parts/Icon/Grid'
import IconHistory from 'components/parts/Icon/History'
import IconHouse from 'components/parts/Icon/House'
import IconInfo from 'components/parts/Icon/Info'
import IconPerson from 'components/parts/Icon/Person'
import IconSideBar from 'components/parts/Icon/SideBar'
import IconTrophy from 'components/parts/Icon/Trophy'
import NavItem from 'components/parts/NavItem'
import style from './SideMenu.module.scss'

interface Props {
  open: boolean
  isSideBar: boolean
  onSideBar: () => void
  onClose: () => void
}

export default function SideMenu(props: Props): React.JSX.Element {
  const { open, isSideBar, onSideBar, onClose } = props

  const router = useRouter()
  const { t } = useTranslation()

  const handleClick = (url: string) => () => {
    router.push(url)
    onClose()
  }

  const handleSideBar = () => {
    onSideBar()
    onClose()
  }

  return (
    <aside className={cx(style.side_menu, open && style.active)}>
      <nav>
        <NavItem className={style.close} icon={<IconArrow size="1.5em" type="left" />} onClick={onClose}>
          <ExImage src="/favicon/myus-icon-round-15-192x192.png" alt="MyUs" size="30" />
        </NavItem>

        {!isSideBar && (
          <ul className={style.sidebar}>
            <NavItem className={style.item} label={t('sideMenu.sidebarShow')} icon={<IconSideBar size="1.5em" />} onClick={handleSideBar} />
          </ul>
        )}

        <ul>
          <NavItem className={style.item} label={t('sideMenu.home')} icon={<IconHouse size="1.5em" />} onClick={handleClick('/')} />
          <NavItem className={style.item} label={t('sideMenu.ranking')} icon={<IconTrophy size="1.5em" />} onClick={handleClick('/menu/ranking')} />
          <NavItem className={style.item} label={t('follow.followee')} icon={<IconPerson size="1.5em" type="check" />} onClick={handleClick('/menu/followee')} />
          <NavItem className={style.item} label={t('sideMenu.channel')} icon={<IconGrid size="1.5em" />} onClick={handleClick('/menu/channel')} />
          <NavItem className={style.item} label={t('sideMenu.watchLater')} icon={<IconClock size="1.5em" />} onClick={handleClick('/menu/watch-later')} />
          <NavItem className={style.item} label={t('sideMenu.watchHistory')} icon={<IconHistory size="1.5em" />} onClick={handleClick('/menu/watch-history')} />
        </ul>

        <ul className={style.footer}>
          <NavItem className={style.item} label={t('sideMenu.overview')} icon={<IconGlobe size="1.5em" />} onClick={handleClick('/menu/overview')} />
          <NavItem className={style.item} label={t('sideMenu.guide')} icon={<IconInfo size="1.5em" />} onClick={handleClick('/menu/guide')} />
          <NavItem className={style.item} label={t('sideMenu.userpolicy')} icon={<IconDocument size="1.5em" type="earmark" />} onClick={handleClick('/menu/userpolicy')} />
          <NavItem className={style.item} label={t('sideMenu.privacy')} icon={<IconDocument size="1.5em" type="base" />} onClick={handleClick('/menu/privacy')} />
        </ul>
      </nav>
    </aside>
  )
}
