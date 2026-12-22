import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut } from 'api/schema/payment'
import { UserMypageOut } from 'api/schema/user/setting'
import cx from 'utils/functions/cx'
import { formatPrice } from 'utils/functions/price'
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
  memberships: PaymentMembershipOut[]
}

export default function SettingMypage(props: Props): React.JSX.Element {
  const { channels, mypage, memberships } = props

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const [channelUlid, setChannelUlid] = useState<string>(channels.find((c) => c.isDefault)!.ulid)

  const handleEdit = () => router.push('/setting/mypage/edit')
  const handleUserpage = () => router.push(`/userpage/${mypage.ulid}`)
  const handleSelectChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)

  const channel = channels.find((c) => c.ulid === channelUlid)
  const membership = memberships[channels.findIndex((c) => c.ulid === channelUlid)]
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
