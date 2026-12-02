import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { putChannel } from 'api/internal/channel'
import { deletePaymentMembership, postPaymentMembership } from 'api/internal/payment'
import { putSettingMypage } from 'api/internal/setting'
import { ChannelIn, ChannelOut } from 'api/schema/channel'
import { PaymentMembershipOut, PaymentSellerOut } from 'api/schema/payment'
import { UserMypageIn, UserMypageOut } from 'api/schema/setting'
import { FetchError } from 'utils/constants/enum'
import { previewUrl } from 'utils/functions/file'
import { priceAmount, priceText } from 'utils/functions/price'
import { hasPlanFeature } from 'utils/functions/user'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconPicture from 'components/parts/Icon/Picture'
import Input from 'components/parts/Input'
import InputImage from 'components/parts/Input/Image'
import SelectBox from 'components/parts/Input/SelectBox'
import Textarea from 'components/parts/Input/Textarea'
import ToggleCard from 'components/parts/Input/ToggleCard'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import AvatarInput from 'components/widgets/AvatarInput'
import PlanHint from 'components/widgets/PlanHint'
import style from '../../Setting.module.scss'

interface Props {
  channels: ChannelOut[]
  mypage: UserMypageOut
  seller: PaymentSellerOut
  memberships: PaymentMembershipOut[]
}

interface MembershipValue {
  isOpen: boolean
  text: string
}

const toMembershipValue = (membership?: PaymentMembershipOut): MembershipValue => {
  const price = membership?.price
  return { isOpen: price !== undefined, text: price ? priceText(price.amount, price.currency) : '' }
}

export default function SettingMypageEdit(props: Props): React.JSX.Element {
  const { channels, mypage, seller, memberships } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { loading, handleLoading } = useLoading()
  const { message, handleError } = useApiError()
  const [channelUlid, setChannelUlid] = useState<string>(channels.find((c) => c.isDefault)!.ulid)
  const [bannerFile, setBannerFile] = useState<File>()
  const [bannerPreview, setBannerPreview] = useState<string>()
  const [avatarFiles, setAvatarFiles] = useState<Record<string, File>>({})
  const [avatarPreviews, setAvatarPreviews] = useState<Record<string, string>>({})
  const [mypageValues, setMypageValues] = useState<UserMypageOut>(mypage)
  const [channelValues, setChannelValues] = useState<Record<string, ChannelOut>>(Object.fromEntries(channels.map((c) => [c.ulid, c])))
  const [membershipValues, setMembershipValues] = useState<Record<string, MembershipValue>>(Object.fromEntries(channels.map((c, i) => [c.ulid, toMembershipValue(memberships[i])])))

  const channel = channelValues[channelUlid]!
  const membership = membershipValues[channelUlid]!
  const currency = memberships[channels.findIndex((c) => c.ulid === channelUlid)]?.price?.currency ?? seller.currency
  const isMembershipPlan = hasPlanFeature(mypage.plan, 'membership')
  const bannerUrl = bannerPreview ?? mypage.banner
  const avatarUrl = avatarPreviews[channelUlid] ?? channel.avatar
  const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))

  const handleBack = () => router.push('/setting/mypage')
  const handleMypageInput = (e: ChangeEvent<HTMLInputElement>) => setMypageValues({ ...mypageValues, [e.target.name]: e.target.value })
  const handleMypageText = (e: ChangeEvent<HTMLTextAreaElement>) => setMypageValues({ ...mypageValues, [e.target.name]: e.target.value })

  const handleBanner = (file: File) => {
    setBannerFile(file)
    setBannerPreview(previewUrl(file, bannerPreview))
  }

  const handleAvatar = (file: File) => {
    setAvatarFiles({ ...avatarFiles, [channelUlid]: file })
    setAvatarPreviews({ ...avatarPreviews, [channelUlid]: previewUrl(file, avatarPreviews[channelUlid]) })
  }

  const handleSelectChannel = (e: ChangeEvent<HTMLSelectElement>) => setChannelUlid(e.target.value)

  const handleChannelInput = (e: ChangeEvent<HTMLInputElement>) => {
    setChannelValues({ ...channelValues, [channelUlid]: { ...channel, [e.target.name]: e.target.value } })
  }

  const handleChannelText = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setChannelValues({ ...channelValues, [channelUlid]: { ...channel, [e.target.name]: e.target.value } })
  }

  const handleMembershipOpen = () => setMembershipValues({ ...membershipValues, [channelUlid]: { ...membership, isOpen: !membership.isOpen } })
  const handleMembershipPrice = (e: ChangeEvent<HTMLInputElement>) => setMembershipValues({ ...membershipValues, [channelUlid]: { ...membership, text: e.target.value } })

  const handleSubmit = async () => {
    handleLoading(true)
    const request: UserMypageIn = { ...mypageValues, bannerFile }
    const ret = await putSettingMypage(request)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Put, message)
      handleLoading(false)
      return
    }

    const changedChannels = channels.filter((c) => {
      const values = channelValues[c.ulid]!
      return values.name !== c.name || values.description !== c.description || avatarFiles[c.ulid]
    })
    const channelRets = await Promise.all(
      changedChannels.map((c) => {
        const { name, description } = channelValues[c.ulid]!
        const channelRequest: ChannelIn = { name, description, avatarFile: avatarFiles[c.ulid] }
        return putChannel(c.ulid, channelRequest)
      }),
    )
    const channelRet = channelRets.find((ret) => ret.isErr())
    if (channelRet?.isErr()) {
      const message = channelRet.error.message
      handleError(FetchError.Put, message)
      handleLoading(false)
      return
    }

    const changedMemberships = channels.filter((c, i) => {
      const values = membershipValues[c.ulid]!
      const initial = toMembershipValue(memberships[i])
      return values.isOpen !== initial.isOpen || (values.isOpen && values.text !== initial.text)
    })
    const membershipRets = await Promise.all(
      changedMemberships.map((c) => {
        const { isOpen, text } = membershipValues[c.ulid]!
        const channelCurrency = memberships[channels.indexOf(c)]?.price?.currency ?? seller.currency
        return isOpen ? postPaymentMembership({ channelUlid: c.ulid, price: priceAmount(text, channelCurrency) }) : deletePaymentMembership({ channelUlid: c.ulid })
      }),
    )
    await Promise.all(changedMemberships.map((c) => queryClient.invalidateQueries({ queryKey: queryKeys.paymentMembership(c.ulid) })))
    const membershipRet = membershipRets.find((ret) => ret.isErr())
    if (membershipRet?.isErr()) {
      const message = membershipRet.error.message
      handleError(FetchError.Put, message)
      handleLoading(false)
      return
    }
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.mypage.title')} type="table" size="l" button={button}>
      {message && (
        <Alert type="error" isPlain className="mb_8">{message}</Alert>
      )}

      <Table>
        <TableRow label={t('setting.mypage.banner')}>
          <InputImage
            id="banner"
            className={style.account_image_edit}
            icon={
              bannerUrl ? (
                <div className={style.mypage_image}>
                  <ExImage src={bannerUrl} width="270" height="56" />
                </div>
              ) : (
                <div className={style.account_image_edit}>
                  <IconPicture size="56" />
                </div>
              )
            }
            onChange={handleBanner}
          />
        </TableRow>
        <TableRow label={t('setting.mypage.email')}>
          <Input name="email" value={mypageValues.email} maxLength={120} onChange={handleMypageInput} />
        </TableRow>
        <TableRow isIndent label={t('setting.mypage.followees')}>
          {mypageValues.followeeCount}
        </TableRow>
        <TableRow isIndent label={t('setting.mypage.followers')}>
          {mypageValues.followerCount}
        </TableRow>
        <TableRow isIndent label={t('setting.mypage.plan')}>
          {mypageValues.plan}
        </TableRow>
        <TableRow label={t('setting.mypage.bio')}>
          <Textarea name="bio" defaultValue={mypageValues.bio} onChange={handleMypageText} />
        </TableRow>
      </Table>

      <SelectBox value={channelUlid} options={channelOptions} onChange={handleSelectChannel} className={style.channel} />

      <Table key={channelUlid}>
        <TableRow label={t('setting.mypage.avatar')}>
          <AvatarInput src={avatarUrl} onChange={handleAvatar} />
        </TableRow>
        <TableRow label={t('setting.mypage.channelName')}>
          <Input name="name" value={channel.name} maxLength={50} onChange={handleChannelInput} />
        </TableRow>
        <TableRow label={t('setting.mypage.description')}>
          <Textarea name="description" defaultValue={channel.description} onChange={handleChannelText} />
        </TableRow>
        <TableRow label={t('setting.mypage.membership')}>
          <VStack gap="8">
            <ToggleCard label={t('setting.mypage.membershipOpen')} isActive={membership.isOpen} disable={!isMembershipPlan} onClick={isMembershipPlan ? handleMembershipOpen : undefined} />
            {!isMembershipPlan && <PlanHint text={t('setting.mypage.membershipPlanHint')} />}
            {membership.isOpen && (
              <>
                <Input label={t('setting.mypage.membershipPriceLabel', { currency })} type="number" name="price" value={membership.text} disabled={!isMembershipPlan} onChange={handleMembershipPrice} />
                <span>{t('setting.mypage.membershipHint')}</span>
              </>
            )}
          </VStack>
        </TableRow>
      </Table>
    </Main>
  )
}
