import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { PaymentPlanOut } from 'types/internal/payment'
import { MypageOut } from 'types/internal/user'
import { postPaymentCancel, postPaymentChange, postPaymentCheckout } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { plans } from 'utils/constants/plan'
import { toLocale } from 'utils/functions/convert'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Modal from 'components/parts/Modal'
import PlanDetail from 'components/widgets/PlanDetail'
import CurrencyNotice from '../CurrencyNotice'
import CurrentBanner from '../CurrentBanner'
import style from '../Payment.module.scss'
import PlanCard from '../PlanCard'

interface Props {
  mypage: MypageOut
  planPrices: PaymentPlanOut[]
}

export default function PaymentChange(props: Props): React.JSX.Element {
  const { mypage, planPrices } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { loading, handleLoading } = useLoading()
  const { toast, handleToast } = useToast()
  const [isCancelModal, setIsCancelModal] = useState<boolean>(false)
  const [isDetailModal, setIsDetailModal] = useState<boolean>(false)
  const [isCancelLoading, setIsCancelLoading] = useState<boolean>(false)
  const [activeName, setActiveName] = useState<string>('')

  const currentPlanName = mypage.plan
  const isPaid = currentPlanName !== 'Free'
  const changeable = plans.filter((plan) => plan.name !== 'Free')
  const comparePlans = [...plans.filter((plan) => plan.name === 'Free'), ...changeable]
  const isChanged = activeName !== '' && activeName !== currentPlanName
  const priceMap = new Map(planPrices.map((p) => [p.name, p.price]))

  const handleBack = () => router.push('/setting/payment')

  const handleCheckout = async () => {
    handleLoading(true)
    const ret = await postPaymentCheckout({ plan: activeName, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await postPaymentChange({ plan: activeName })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    setActiveName('')
    handleToast(t('setting.payment.changed'), false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingMypage })
  }

  const handleCancelModal = () => setIsCancelModal(!isCancelModal)
  const handleDetailModal = () => setIsDetailModal(!isDetailModal)

  const handleCancelSubmit = async () => {
    setIsCancelLoading(true)
    const ret = await postPaymentCancel()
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

  return (
    <Main metaTitle={t('setting.payment.changeTitle')} size="m" toast={toast}>
      <div className={style.payment}>
        <CurrentBanner planName={currentPlanName} notice="" />

        <div className={style.plans}>
          {changeable.map((plan) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              price={priceMap.get(plan.name)}
              active={activeName === plan.name}
              onClick={() => setActiveName(plan.name)}
              current={plan.name === currentPlanName}
            />
          ))}
        </div>

        <button type="button" className={style.detail_button} onClick={handleDetailModal}>
          {t('setting.payment.detail.open')}
        </button>

        <CurrencyNotice isPaid={isPaid} />

        <div className={style.actions}>
          {isPaid ? (
            <Button color="green" name={t('setting.button.change')} disabled={!isChanged} loading={loading} onClick={handleSubmit} />
          ) : (
            <Button color="purple" name={t('setting.payment.purchase')} disabled={!isChanged} loading={loading} onClick={handleCheckout} />
          )}
          <Button color="blue" name={t('setting.button.cancel')} onClick={handleBack} />
          {isPaid && <Button color="red" name={t('setting.payment.cancel')} onClick={handleCancelModal} />}
        </div>
      </div>

      <PlanDetail open={isDetailModal} plans={comparePlans} onClose={handleDetailModal} />
      <Modal
        open={isCancelModal}
        onClose={handleCancelModal}
        title={t('setting.payment.cancelTitle')}
        actions={[
          { name: t('setting.button.cancel'), color: 'white', onClick: handleCancelModal, disabled: isCancelLoading },
          { name: t('setting.payment.cancel'), color: 'red', onClick: handleCancelSubmit, loading: isCancelLoading },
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
