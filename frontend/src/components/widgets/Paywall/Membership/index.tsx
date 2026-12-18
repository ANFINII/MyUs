import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useMembership } from 'components/hooks/useMembership'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import MembershipIntro from 'components/widgets/MembershipIntro'
import LoginRequired from 'components/widgets/Status/LoginRequired'
import style from './Membership.module.scss'

interface Props {
  channelUlid: string
  channelName: string
  channelAvatar: string
  className?: string
}

export default function PaywallMembership(props: Props): React.JSX.Element {
  const { channelUlid, channelName, channelAvatar, className } = props

  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { data, isLoading, loading, handleJoin } = useMembership(channelUlid)

  const price = data?.price
  const isOpen = price !== undefined && !data?.isClosed

  return (
    <section className={cx(style.wall, className)}>
      <div className={style.banner}>{!isLoading && <ExImage src={data?.banner} title={channelName} />}</div>
      <div className={style.head}>
        <ExImage src={channelAvatar} title={channelName} className={style.avatar} />
        <h3 className={style.title}>{t('membership.bannerTitle', { name: channelName })}</h3>
      </div>
      <div className={style.intro}>{!isLoading && !!data?.description && <MembershipIntro text={data.description} isFull />}</div>
      <div className={style.gold}>
        <div className={style.row}>
          {isLoading ? (
            <>
              <span className={style.skeleton_price} />
              <span className={style.skeleton_button} />
            </>
          ) : (
            <>
              <p className={style.price}>
                {price && formatPrice(price.amount, price.currency, i18n.language)}
                {price && <span className={style.unit}>{t('membership.perMonth')}</span>}
              </p>
              {!isOpen ? (
                <p className={style.closed}>{t('membership.closed')}</p>
              ) : user.isActive ? (
                <Button color="white" name={t('membership.join')} loading={loading} onClick={handleJoin} />
              ) : (
                <LoginRequired />
              )}
            </>
          )}
        </div>
        <p className={style.notice}>{t('membership.notice', { name: channelName })}</p>
      </div>
    </section>
  )
}
