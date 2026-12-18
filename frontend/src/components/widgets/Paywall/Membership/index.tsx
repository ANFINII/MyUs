import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useMembership } from 'components/hooks/useMembership'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import Link from 'components/parts/Link'
import MembershipIntro from 'components/widgets/MembershipIntro'
import style from './Membership.module.scss'

interface Props {
  channelUlid: string
  channelName: string
  channelAvatar: string
  ownerUlid: string
  className?: string
}

export default function PaywallMembership(props: Props): React.JSX.Element {
  const { channelUlid, channelName, channelAvatar, ownerUlid, className } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { data, isLoading, loading, handleJoin } = useMembership(channelUlid)

  const price = data?.price
  const isOpen = price !== undefined && !data?.isClosed
  const note = !isOpen ? t('membership.closedNotice') : user.isActive ? t('membership.cancelAnytime') : t('membership.loginToJoin')

  const handleLogin = () => router.push('/account/login')

  return (
    <section className={cx(style.wall, className)}>
      <div className={style.banner}>{!isLoading && <ExImage src={data?.banner} title={channelName} />}</div>
      <div className={style.head}>
        <Link href={`/userpage/${ownerUlid}`} className={style.avatar_link}>
          <ExImage src={channelAvatar} title={channelName} className={style.avatar} />
        </Link>
        <h3 className={style.title}>{t('membership.bannerTitle', { name: channelName })}</h3>
      </div>
      <div className={style.intro}>{!isLoading && !!data?.description && <MembershipIntro text={data.description} isFull />}</div>
      <div className={style.gold}>
        <div className={style.row}>
          {isLoading ? (
            <>
              <div className={style.main}>
                <span className={style.skeleton_price} />
                <span className={style.skeleton_note} />
              </div>
              <span className={style.skeleton_button} />
            </>
          ) : (
            <>
              <div className={style.main}>
                <p className={style.price}>
                  {isOpen ? formatPrice(price.amount, price.currency, i18n.language) : t('membership.stopped')}
                  {isOpen && <span className={style.unit}>{t('membership.perMonth')}</span>}
                </p>
                <p className={style.note}>{note}</p>
              </div>
              {isOpen && !user.isActive ? (
                <Button color="blue" name={t('status.login')} onClick={handleLogin} />
              ) : (
                <Button color="gold" name={t('membership.join')} loading={loading} disabled={!isOpen} onClick={handleJoin} />
              )}
            </>
          )}
        </div>
        <p className={style.notice}>{t('membership.notice', { name: channelName })}</p>
      </div>
    </section>
  )
}
