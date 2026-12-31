import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postLogout } from 'api/internal/auth'
import { FetchError } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import IconArrow from 'components/parts/Icon/Arrow'
import IconCredit from 'components/parts/Icon/Credit'
import IconPalette from 'components/parts/Icon/Palette'
import IconPerson from 'components/parts/Icon/Person'
import NavItem from 'components/parts/NavItem'
import style from './DropMenu.module.scss'

interface Props {
  open: boolean
  onClose: () => void
}

export default function DropMenuProfile(props: Props): React.JSX.Element {
  const { open, onClose } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { resetUser } = useUser()
  const { handleToast } = useToast()

  const handleRouter = (url: string) => {
    router.push(url)
    onClose()
  }

  const handleLogin = () => handleRouter('/account/login')

  const handleLogout = async () => {
    const ret = await postLogout()
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    resetUser()
    router.push(router.buildUrl('/account/login'))
  }

  return (
    <nav className={cx(style.drop_menu, open && style.active)}>
      <ul>
        <NavItem className={style.item} label={t('profileMenu.account')} icon={<IconPerson size="1.5em" type="circle" />} onClick={() => handleRouter('/setting/profile')} />
        <NavItem className={style.item} label={t('profileMenu.mypage')} icon={<IconPerson size="1.5em" type="square" />} onClick={() => handleRouter('/setting/mypage')} />
        <NavItem className={style.item} label={t('profileMenu.custom')} icon={<IconPalette size="1.5em" />} onClick={() => handleRouter('/setting/custom')} />
        <NavItem className={style.item} label={t('profileMenu.payment')} icon={<IconCredit size="1.5em" />} onClick={() => handleRouter('/setting/payment')} />
        <NavItem className={style.item} label={t('account.withdrawal.title')} icon={<IconPerson size="1.5em" type="cross" />} onClick={() => handleRouter('/account/withdrawal')} />
        <NavItem className={style.item} label={t('status.login')} icon={<IconArrow size="1.5em" type="in" />} onClick={handleLogin} />
        <NavItem className={style.item} label={t('profileMenu.logout')} icon={<IconArrow size="1.5em" type="out" />} onClick={handleLogout} />
      </ul>
    </nav>
  )
}
