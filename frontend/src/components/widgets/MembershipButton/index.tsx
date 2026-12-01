import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { paymentMembershipQuery } from 'lib/query/options'
import { postPaymentMembershipCancel, postPaymentMembershipCheckout } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { toDate } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'

interface Props {
  channelUlid: string
  isSelf: boolean
}

export default function MembershipButton(props: Props): React.JSX.Element {
  const { channelUlid, isSelf } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const membership = useQuery(paymentMembershipQuery(channelUlid))

  const data = membership.data
  if (isSelf || data?.price === undefined) return <></>

  const periodEnd = data.periodEndsAt ? toDate(data.periodEndsAt).toLocaleDateString(i18n.language) : ''

  const handleModal = () => setIsModal(!isModal)

  const handleJoin = async () => {
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentMembershipCheckout({ channelUlid, locale })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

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
    const isOpen = !data.isClosed && user.isActive
    return <Button color="gold" size="s" name={t(data.isClosed ? 'membership.closed' : 'membership.join')} disabled={!isOpen} loading={loading} onClick={handleJoin} />
  }

  const close = { name: t('action.cancel'), color: 'white' as const, onClick: handleModal }
  const cancel = { name: t('membership.cancel'), color: 'red' as const, loading, onClick: handleCancel }
  const actions = data.isCanceled ? [close] : [cancel, close]

  return (
    <>
      <Button color="gold" size="s" name={t('membership.member')} onClick={handleModal} />
      <Modal open={isModal} onClose={handleModal} title={t('membership.member')} size="s" actions={actions}>
        <p>{data.isCanceled ? t('membership.canceledNotice', { periodEnd }) : t('membership.nextPayment', { periodEnd })}</p>
      </Modal>
    </>
  )
}
