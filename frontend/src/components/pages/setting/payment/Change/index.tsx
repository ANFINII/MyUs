import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postPaymentSubscriptionCancel, putPaymentSubscription, postPaymentSubscriptionCheckout } from 'api/internal/payment'
import { PaymentPlanOut } from 'api/schema/payment'
import { UserMypageOut } from 'api/schema/user/setting'
import { FetchError } from 'utils/constants/enum'
import { usePayment } from 'components/hooks/usePayment'
import { usePlans } from 'components/hooks/usePlans'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'
import PurchaseModal from 'components/widgets/PurchaseModal'
import TextLink from 'components/widgets/TextLink'
import CurrentBanner from '../CurrentBanner'
import PaymentFooter from '../Footer'
import PlanCard from '../PlanCard'
import style from '../Payment.module.scss'

interface Props {
  mypage: UserMypageOut
  planPrices: PaymentPlanOut[]
}

export default function PaymentChange(props: Props): React.JSX.Element {
  const { mypage, planPrices } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { loading, handleLoading, handlePayment } = usePayment()
  const { handleToast } = useToast()
  const plans = usePlans()
  const [isPlanModal, setIsPlanModal] = useState<boolean>(false)
  const [isCancelModal, setIsCancelModal] = useState<boolean>(false)
  const [isCancelLoading, setIsCancelLoading] = useState<boolean>(false)
  const [activeName, setActiveName] = useState<string>('')

  const currentPlanName = mypage.plan
  const isPaid = currentPlanName !== 'Free'
  const changeable = plans.filter((plan) => plan.name !== 'Free')
  const isChanged = activeName !== '' && activeName !== currentPlanName
  const priceMap = new Map(planPrices.map((p) => [p.name, p.price]))
  const activePrice = isChanged ? priceMap.get(activeName) : undefined

  const handleBack = () => router.push('/setting/payment')
  const handlePlanModal = () => setIsPlanModal(!isPlanModal)
  const handleCancelModal = () => setIsCancelModal(!isCancelModal)
  const handleCheckout = () => handlePayment((locale) => postPaymentSubscriptionCheckout({ plan: activeName, locale }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putPaymentSubscription({ plan: activeName })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(t('setting.payment.changed'), false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingMypage })
    router.push('/setting/payment')
  }

  const handleCancelSubmit = async () => {
    setIsCancelLoading(true)
    const ret = await postPaymentSubscriptionCancel()
    setIsCancelLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    setIsCancelModal(false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingMypage })
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentSubscription })
    router.push('/setting/payment')
  }

  const applyName = t(isPaid ? 'action.change' : 'action.apply')

  return (
    <Main metaTitle={t('setting.payment.changeTitle')} size="m">
      <div className={style.payment}>
        <CurrentBanner planName={currentPlanName} notice="" />

        <div className={style.plans}>
          {changeable.map((plan) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              price={priceMap.get(plan.name)}
              active={activeName === plan.name}
              current={plan.name === currentPlanName}
              onClick={() => setActiveName(plan.name)}
            />
          ))}
        </div>

        <TextLink href="/menu/guide/plan-compare" className={style.detail_link} isNewTab>
          {t('setting.payment.detail.open')}
        </TextLink>

        <div className={style.actions}>
          <Button name={t('action.cancel')} color="white" onClick={handleBack} />
          {activePrice && <Button name={applyName} color="purple" onClick={handlePlanModal} />}
        </div>

        {isPaid && (
          <div className={style.actions}>
            <Button name={t('setting.payment.cancel')} color="red" onClick={handleCancelModal} />
          </div>
        )}

        <PaymentFooter />
      </div>

      {activePrice && (
        <PurchaseModal
          open={isPlanModal}
          onClose={handlePlanModal}
          kind={isPaid ? 'planChange' : 'plan'}
          title={t('setting.payment.planName', { name: activeName })}
          price={activePrice}
          button={<Button name={applyName} color="purple" loading={loading} onClick={isPaid ? handleSubmit : handleCheckout} />}
        />
      )}

      <Modal
        open={isCancelModal}
        onClose={handleCancelModal}
        title={t('setting.payment.cancelTitle')}
        actions={[
          { name: t('setting.payment.cancel'), color: 'red', loading: isCancelLoading, onClick: handleCancelSubmit },
          { name: t('action.cancel'), color: 'white', disabled: isCancelLoading, onClick: handleCancelModal },
        ]}
      >
        <div className="fs_14">
          <p>{t('setting.payment.cancelConfirm')}</p>
          <p>{t('setting.payment.cancelNotice')}</p>
        </div>
      </Modal>
    </Main>
  )
}
