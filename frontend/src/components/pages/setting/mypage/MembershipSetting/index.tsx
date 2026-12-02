import { useState, ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { paymentMembershipQuery, paymentSellerQuery } from 'lib/query/options'
import { postPaymentMembership, deletePaymentMembership } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { formatPrice, priceAmount, priceText } from 'utils/functions/price'
import { hasPlanFeature } from 'utils/functions/user'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import ToggleCard from 'components/parts/Input/ToggleCard'
import Modal from 'components/parts/Modal'
import HStack from 'components/parts/Stack/Horizontal'
import VStack from 'components/parts/Stack/Vertical'
import PlanHint from 'components/widgets/PlanHint'

interface Props {
  channelUlid: string
  plan: string
}

export default function MembershipSetting(props: Props): React.JSX.Element {
  const { channelUlid, plan } = props

  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const membership = useQuery(paymentMembershipQuery(channelUlid))
  const seller = useQuery(paymentSellerQuery())
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [text, setText] = useState<string>('')

  const price = membership.data?.price
  const currency = price?.currency ?? seller.data?.currency
  const isPlanOk = hasPlanFeature(plan, 'membership')
  const isSellerOk = !!seller.data?.isEnabled || price !== undefined
  const isOpenable = isPlanOk && isSellerOk

  const handleModal = () => {
    setIsOpen(price !== undefined)
    setText(price ? priceText(price.amount, price.currency) : '')
    setIsModal(!isModal)
  }

  const handleOpen = () => setIsOpen(!isOpen)
  const handlePrice = (e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)

  const handleSave = async () => {
    if (currency === undefined) return
    handleLoading(true)
    const ret = isOpen ? await postPaymentMembership({ channelUlid, price: priceAmount(text, currency) }) : await deletePaymentMembership({ channelUlid })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentMembership(channelUlid) })
    setIsModal(false)
    handleToast(t(isOpen ? 'setting.mypage.membershipSaved' : 'setting.mypage.membershipDeleted'), false)
  }

  const save = { name: t('action.save'), color: 'blue' as const, loading, onClick: handleSave }
  const cancel = { name: t('action.cancel'), color: 'white' as const, onClick: handleModal }
  const actions = isOpenable ? [save, cancel] : [cancel]

  return (
    <HStack gap="8" justify="between">
      <span>{price ? t('setting.mypage.membershipPrice', { price: formatPrice(price.amount, price.currency, i18n.language) }) : t('setting.mypage.membershipNone')}</span>
      <Button color="white" size="s" name={price ? t('action.edit') : t('setting.mypage.membershipCreate')} onClick={handleModal} />
      <Modal open={isModal} onClose={handleModal} title={t('setting.mypage.membership')} size="s" actions={actions}>
        <VStack gap="8">
          <ToggleCard label={t('setting.mypage.membershipOpen')} isActive={isOpen} disable={!isOpenable} onClick={isOpenable ? handleOpen : undefined} />
          {!isOpenable && <PlanHint text={isPlanOk ? t('manage.form.saleSellerHint') : t('setting.mypage.membershipPlanHint')} />}
          <Input label={t('setting.mypage.membershipPriceLabel', { currency })} type="number" name="price" value={text} disabled={!isOpen} onChange={handlePrice} />
          <span>{t('setting.mypage.membershipHint')}</span>
        </VStack>
      </Modal>
    </HStack>
  )
}
