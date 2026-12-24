import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postPaymentMembershipCancel } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useMembership } from 'components/hooks/useMembership'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import PaywallMembership from 'components/widgets/Paywall/Membership'

interface Props {
  channel: { ulid: string; name: string; avatar: string; owner: { ulid: string } }
  isSelf: boolean
}

export default function MembershipButton(props: Props): React.JSX.Element {
  const { channel, isSelf } = props
  const channelUlid = channel.ulid

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { data, loading, handleLoading } = useMembership(channelUlid)
  const isReflecting = useReflect(router.query.paid === channelUlid && data?.isMember === false, queryKeys.paymentMembership(channelUlid))
  const [isModal, setIsModal] = useState<boolean>(false)

  if (data?.price === undefined) return <></>

  const periodEnd = data.periodEndsAt ? toDate(data.periodEndsAt).toLocaleDateString(i18n.language) : ''
  const handleModal = () => setIsModal(!isModal)

  const handleCancel = async () => {
    handleLoading(true)
    const ret = await postPaymentMembershipCancel({ channelUlid })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentMembership(channelUlid) })
    setIsModal(false)
    handleToast(t('membership.canceled', { periodEnd: toDate(ret.value.periodEndsAt).toLocaleDateString(i18n.language) }), false)
  }

  if (!data.isMember) {
    return (
      <>
        <Button name={t(data.isClosed ? 'membership.closed' : 'membership.join')} color="gold" size="s" disabled={isSelf || data.isClosed} loading={isReflecting} onClick={handleModal} />
        <Modal open={isModal} onClose={handleModal} title={t('membership.join')} size="l">
          <PaywallMembership channelUlid={channelUlid} channelName={channel.name} channelAvatar={channel.avatar} ownerUlid={channel.owner.ulid} />
        </Modal>
      </>
    )
  }

  const close = { name: t('action.cancel'), color: 'white' as const, onClick: handleModal }
  const cancel = { name: t('membership.cancel'), color: 'red' as const, loading, onClick: handleCancel }
  const actions = data.isCanceled ? [close] : [cancel, close]

  return (
    <>
      <Button name={t('membership.member')} color="white" size="s" onClick={handleModal} />
      <Modal open={isModal} onClose={handleModal} title={t('membership.member')} actions={actions} size="m">
        <VStack gap="8">
          {!data.isCanceled && <p>{t('membership.memberNotice', { name: channel.name })}</p>}
          <p>{data.isCanceled ? t('membership.canceledNotice', { periodEnd }) : t('membership.nextPayment', { periodEnd })}</p>
        </VStack>
      </Modal>
    </>
  )
}
