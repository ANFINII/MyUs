import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { PaymentPlanOut } from 'types/internal/payment'
import { UserMypageOut } from 'types/internal/setting'
import { postPaymentSubscriptionCancel, putPaymentSubscription, postPaymentSubscriptionCheckout } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { plans } from 'utils/constants/plan'
import { toLocale } from 'utils/functions/convert'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Link from 'components/parts/Link'
import Modal from 'components/parts/Modal'
import CurrencyNotice from '../CurrencyNotice'
import CurrentBanner from '../CurrentBanner'
import style from '../Payment.module.scss'
import PlanCard from '../PlanCard'

interface Props {
  mypage: UserMypageOut
  planPrices: PaymentPlanOut[]
}

export default function PaymentChange(props: Props): React.JSX.Element {
  const { mypage, planPrices } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isCancelModal, setIsCancelModal] = useState<boolean>(false)
  const [isCancelLoading, setIsCancelLoading] = useState<boolean>(false)
  const [activeName, setActiveName] = useState<string>('')

  const currentPlanName = mypage.plan
  const isPaid = currentPlanName !== 'Free'
  const changeable = plans.filter((plan) => plan.name !== 'Free')
  const isChanged = activeName !== '' && activeName !== currentPlanName
  const priceMap = new Map(planPrices.map((p) => [p.name, p.price]))

  const handleBack = () => router.push('/setting/payment')

  const handleCheckout = async () => {
    handleLoading(true)
    const ret = await postPaymentSubscriptionCheckout({ plan: activeName, locale: toLocale(router.locale) })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putPaymentSubscription({ plan: activeName })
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
              onClick={() => setActiveName(plan.name)}
              current={plan.name === currentPlanName}
            />
          ))}
        </div>

        <Link href="/menu/guide#plan" className={style.detail_link} isNewTab>
          {t('setting.payment.detail.open')}
        </Link>

        <CurrencyNotice isPaid={isPaid} />

        <div className={style.actions}>
          {isPaid ? (
            <Button color="green" name={t('action.save')} disabled={!isChanged} loading={loading} onClick={handleSubmit} />
          ) : (
            <Button color="purple" name={t('action.purchase')} disabled={!isChanged} loading={loading} onClick={handleCheckout} />
          )}
          <Button color="blue" name={t('action.cancel')} onClick={handleBack} />
          {isPaid && <Button color="red" name={t('setting.payment.cancel')} onClick={handleCancelModal} />}
        </div>
      </div>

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
