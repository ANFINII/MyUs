import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { postPaymentSellerOnboard } from 'api/internal/payment'
import { ChannelOut } from 'api/schema/channel'
import { PaymentAdvertiseShareChannelOut, PaymentMembershipOut, PaymentSellerOut } from 'api/schema/payment'
import { UserMypageOut } from 'api/schema/user/setting'
import { adShareStatusMap } from 'utils/constants/map'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
import { useDatetime } from 'components/hooks/useDatetime'
import { usePayment } from 'components/hooks/usePayment'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import IconPerson from 'components/parts/Icon/Person'
import IconPicture from 'components/parts/Icon/Picture'
import Select from 'components/parts/Input/Select'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import LightBox from 'components/widgets/LightBox'
import style from '../Setting.module.scss'

interface Props {
  channels: ChannelOut[]
  mypage: UserMypageOut
  seller: PaymentSellerOut
  memberships: PaymentMembershipOut[]
  shareChannels: PaymentAdvertiseShareChannelOut[]
}

export default function SettingMypage(props: Props): React.JSX.Element {
  const { channels, mypage, seller, memberships, shareChannels } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { formatNumericDate } = useDatetime()
  const { loading, handlePayment } = usePayment()
  const [channelUlid, setChannelUlid] = useState<string>(channels.find((c) => c.isDefault)!.ulid)

  const handleEdit = () => router.push('/setting/mypage/edit')
  const handleUserpage = () => router.push(`/userpage/${mypage.ulid}`)
  const handleSellerOnboard = () => handlePayment((locale) => postPaymentSellerOnboard({ locale }))
  const handleSelectChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)

  const channelIndex = channels.findIndex((c) => c.ulid === channelUlid)
  const channel = channels[channelIndex]
  const membership = memberships[channelIndex]
  const shareChannel = shareChannels[channelIndex]
  const price = membership?.price
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))

  const button = (
    <HStack gap="4">
      <Button name={t('action.edit')} color="blue" size="s" onClick={handleEdit} />
      <Button name={t('setting.mypage.userpage')} color="purple" size="s" onClick={handleUserpage} />
    </HStack>
  )

  return (
    <Main title={t('setting.mypage.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow label={t('setting.mypage.banner')}>
          {mypage.banner !== '' ? (
            <label htmlFor="account_image" className={style.mypage_image}>
              <LightBox width=" 270" height="56" src={mypage.banner} />
            </label>
          ) : (
            <label htmlFor="account_image" className={style.account_image_edit}>
              <IconPicture size="56" />
            </label>
          )}
        </TableRow>
        <TableRow label={t('setting.mypage.email')} isIndent>
          {mypage.email}
        </TableRow>
        <TableRow label={t('setting.mypage.followees')} isIndent>
          {mypage.followeeCount}
        </TableRow>
        <TableRow label={t('setting.mypage.followers')} isIndent>
          {mypage.followerCount}
        </TableRow>
        <TableRow label={t('setting.mypage.plan')} isIndent>
          {mypage.plan}
        </TableRow>
        <TableRow label={t('setting.mypage.seller')} isIndent>
          {seller.isEnabled && t('setting.mypage.sellerEnabled')}
          {!seller.isEnabled && !seller.canRegister && t('error.sellerCountryUnavailable')}
          {!seller.isEnabled && seller.canRegister && (
            <HStack gap="8">
              {seller.isRegistered ? t('setting.mypage.sellerPending') : t('setting.mypage.sellerNone')}
              <Button
                name={seller.isRegistered ? t('setting.mypage.sellerContinue') : t('setting.mypage.sellerRegister')}
                color="blue"
                size="s"
                loading={loading}
                onClick={handleSellerOnboard}
              />
            </HStack>
          )}
        </TableRow>
        <TableRow label={t('setting.mypage.bio')} isIndent>
          <div className={cx('pv_4 ws_wrap', style.text_scroll)}>{mypage.bio}</div>
        </TableRow>
      </Table>

      <HStack justify="between" gap="8">
        <Select value={channelUlid} className={style.channel} size="s" options={channelOptions} onChange={handleSelectChannel} />
      </HStack>

      <Table>
        {channel && (
          <>
            <TableRow label={t('setting.mypage.avatar')}>
              {channel.avatar !== '' ? (
                <label className={style.account_image}>
                  <LightBox size="56" src={channel.avatar} title={channel.name} />
                </label>
              ) : (
                <label className={style.account_image_edit}>
                  <IconPerson size="56" type="square" />
                </label>
              )}
            </TableRow>
            <TableRow label={t('setting.mypage.channelName')} isIndent>
              {channel.name}
            </TableRow>
            <TableRow label={t('setting.mypage.description')} isIndent>
              <div className={cx('pv_4 ws_wrap', style.text_scroll)}>{channel.description}</div>
            </TableRow>
            <TableRow label={t('setting.mypage.adShare')} isIndent>
              {shareChannel && adShareStatusMap[shareChannel.status](t, shareChannel.startedAt ? formatNumericDate(shareChannel.startedAt) : '')}
            </TableRow>
            <TableRow label={t('setting.mypage.membership')} isIndent>
              {price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')}
            </TableRow>
            {price && (
              <>
                <TableRow label={t('setting.mypage.membershipMemberCount')} isIndent>
                  {membership.memberCount}
                </TableRow>
                <TableRow label={t('setting.mypage.membershipDescription')} isIndent>
                  <div className={cx('pv_4 ws_wrap', style.text_scroll)}>{membership.description}</div>
                </TableRow>
              </>
            )}
          </>
        )}
      </Table>
    </Main>
  )
}
