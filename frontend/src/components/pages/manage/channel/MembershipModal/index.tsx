import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { paymentMembershipQuery, paymentSellerQuery } from 'lib/query/options'
import { postPaymentMembership, deletePaymentMembership } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { priceAmount, priceText } from 'utils/functions/price'
import { hasPlanFeature } from 'utils/functions/user'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Input from 'components/parts/Input'
import Textarea from 'components/parts/Input/Textarea'
import ToggleField from 'components/parts/Input/ToggleField'
import Modal from 'components/parts/Modal'
import VStack from 'components/parts/Stack/Vertical'
import PlanHint from 'components/widgets/PlanHint'

const MEMBERSHIP_SUBSCRIBER_MIN = 10000
const MEMBERSHIP_DESCRIPTION_MAX = 500

interface Props {
  open: boolean
  onClose: () => void
  channelUlid: string
  subscriberCount: number
  plan: string
}

export default function MembershipModal(props: Props): React.JSX.Element {
  const { open, onClose, channelUlid, subscriberCount, plan } = props

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const membership = useQuery(paymentMembershipQuery(channelUlid))
  const seller = useQuery(paymentSellerQuery())

  const price = membership.data?.price

  const [isOpen, setIsOpen] = useState<boolean>(price !== undefined)
  const [text, setText] = useState<string>(price ? priceText(price.amount, price.currency) : '')
  const [description, setDescription] = useState<string>(membership.data?.description ?? '')

  const currency = price?.currency ?? seller.data?.currency
  const isPlanOk = hasPlanFeature(plan, 'membership')
  const isSellerOk = !!seller.data?.isEnabled || price !== undefined
  const isSubscriberOk = subscriberCount >= MEMBERSHIP_SUBSCRIBER_MIN || price !== undefined
  const isOpenable = isPlanOk && isSellerOk && isSubscriberOk
  const isSellerHint = isPlanOk && isSubscriberOk && !isSellerOk

  const handleOpen = () => setIsOpen(!isOpen)
  const handlePrice = (e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)
  const handleDescription = (e: ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)

  const handleClose = () => {
    setIsOpen(price !== undefined)
    setText(price ? priceText(price.amount, price.currency) : '')
    setDescription(membership.data?.description ?? '')
    onClose()
  }

  const savedText = () => {
    if (!isOpen) return t('setting.mypage.membershipDeleted')
    if (!price) return t('setting.mypage.membershipCreated')
    return t('setting.mypage.membershipSaved')
  }

  const handleSave = async () => {
    if (currency === undefined) return
    handleLoading(true)
    const ret = isOpen ? await postPaymentMembership({ channelUlid, price: priceAmount(text, currency), description }) : await deletePaymentMembership({ channelUlid })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentMembership(channelUlid) })
    onClose()
    handleToast(savedText(), false)
  }

  const membershipHint = () => {
    if (!isPlanOk) return t('setting.mypage.membershipPlanHint')
    if (!isSubscriberOk) return t('setting.mypage.membershipSubscriberHint', { count: MEMBERSHIP_SUBSCRIBER_MIN.toLocaleString() })
    return t('setting.mypage.membershipSellerHint')
  }

  const save = { name: t('action.save'), color: 'green' as const, loading, onClick: handleSave }
  const create = { name: t('setting.mypage.membershipCreate'), color: 'gold' as const, loading, disabled: !isOpen, onClick: handleSave }
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleClose }
  const actions = isOpenable ? [price ? save : create, cancel] : [cancel]

  return (
    <Modal open={open} onClose={handleClose} title={t('setting.mypage.membership')} actions={actions}>
      <VStack gap="8">
        <ToggleField label={t('setting.mypage.membershipOpen')} isActive={isOpen} disable={!isOpenable} onClick={isOpenable ? handleOpen : undefined} />
        {!isOpenable && <PlanHint text={membershipHint()} href={isSellerHint ? '/setting/mypage' : undefined} linkText={isSellerHint ? t('manage.form.limitedSetting') : undefined} />}
        <Input label={t('setting.mypage.membershipPriceLabel', { currency })} value={text} type="number" name="price" disabled={!isOpen} onChange={handlePrice} />
        <Textarea
          label={t('setting.mypage.membershipDescription')}
          value={description}
          name="description"
          placeholder={t('setting.mypage.membershipDescriptionPlaceholder')}
          maxHeight="m"
          maxLength={MEMBERSHIP_DESCRIPTION_MAX}
          disabled={!isOpen}
          onChange={handleDescription}
        />
        <PlanHint text={t('setting.mypage.membershipHint')} href="/menu/guide#support_membership" linkText={t('setting.mypage.membershipRule')} />
      </VStack>
    </Modal>
  )
}
