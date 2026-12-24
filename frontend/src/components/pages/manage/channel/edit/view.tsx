import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { putChannel } from 'api/internal/channel'
import { ChannelIn, ChannelOut } from 'api/schema/channel'
import { PaymentAdvertiseShareChannelOut, PaymentMembershipOut, PaymentSellerOut } from 'api/schema/payment'
import { Fetch, FetchError } from 'utils/constants/enum'
import { formatPrice } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import AdShareInput from '../AdShareInput'
import ChannelForm from '../Form'
import MembershipModal from '../MembershipModal'

interface Props {
  channel: ChannelOut
  membership: PaymentMembershipOut
  shareChannel: PaymentAdvertiseShareChannelOut
  seller: PaymentSellerOut
  plan: string
}

export default function ChannelEdit(props: Props): React.JSX.Element {
  const { channel, membership, shareChannel, seller, plan } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [values, setValues] = useState<ChannelIn>({ name: channel.name, description: channel.description })
  const [isMembershipModal, setIsMembershipModal] = useState<boolean>(false)

  const price = membership.price
  const handleBack = () => router.push('/manage/channel')
  const handleMembershipModal = () => setIsMembershipModal(!isMembershipModal)

  const member = {
    price: price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone'),
    action: price ? t('action.edit') : t('setting.mypage.membershipCreate'),
    isActive: isMembershipModal,
    onClick: handleMembershipModal,
  }

  const handleForm = async () => {
    if (loading) return
    const { name } = values
    if (!validate({ name })) return
    handleLoading(true)
    const ret = await putChannel(channel.ulid, values)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Put), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.channels })
    handleToast(Fetch.Save, false)
  }

  const button = (
    <HStack gap="4">
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleForm} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title="Channel" type="table" size="l" isFooter={false} button={button}>
      <ChannelForm values={values} avatar={channel.avatar} error={error} membership={member} onChange={setValues}>
        <AdShareInput channelUlid={channel.ulid} shareChannel={shareChannel} seller={seller} />
      </ChannelForm>
      {isMembershipModal && <MembershipModal open onClose={handleMembershipModal} channelUlid={channel.ulid} subscriberCount={channel.subscriberCount} plan={plan} />}
    </Main>
  )
}
