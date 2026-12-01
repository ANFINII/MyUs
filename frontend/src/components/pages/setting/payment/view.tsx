import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { PaymentPlanOut, PaymentSellerOut, PaymentSubscriptionOut } from 'types/internal/payment'
import { UserMypageOut } from 'types/internal/setting'
import { getPaymentSellerSales, deletePaymentSubscriptionCancel, postPaymentMethod, postPaymentSellerOnboard } from 'api/internal/payment'
import { FetchError } from 'utils/constants/enum'
import { plans } from 'utils/constants/plan'
import { toLocale } from 'utils/functions/convert'
import { datetimeLocal, nowDate, toDate } from 'utils/functions/datetime'
import { downloadCsv } from 'utils/functions/file'
import { amountText } from 'utils/functions/price'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import CurrencyNotice from './CurrencyNotice'
import CurrentBanner from './CurrentBanner'
import style from './Payment.module.scss'
import PlanCard from './PlanCard'

const SALES_START_YEAR = 2026

interface Props {
  mypage: UserMypageOut
  subscription: PaymentSubscriptionOut
  planPrices: PaymentPlanOut[]
  seller: PaymentSellerOut
}

export default function Payment(props: Props): React.JSX.Element {
  const { mypage, subscription, planPrices, seller } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isMethodLoading, setIsMethodLoading] = useState<boolean>(false)
  const [isSellerLoading, setIsSellerLoading] = useState<boolean>(false)
  const [isSalesLoading, setIsSalesLoading] = useState<boolean>(false)
  const [year, setYear] = useState<string>(String(nowDate.year))

  const currentPlan = mypage.plan
  const purchasable = plans.filter((plan) => plan.name !== 'Free')
  const priceMap = new Map(planPrices.map((p) => [p.name, p.price]))
  const isPaid = currentPlan !== 'Free'
  const isCanceled = isPaid && subscription.isCanceled
  const isPastDue = isPaid && subscription.isPastDue
  const cancelNotice = isCanceled ? t('setting.payment.cancelScheduled', { periodEnd: toDate(subscription.periodEndsAt).toLocaleDateString(i18n.language) }) : ''
  const notice = isPastDue ? t('setting.payment.pastDue') : cancelNotice
  const sellerPending = seller.isRegistered ? t('setting.payment.seller.pending') : t('setting.payment.seller.description')
  const sellerNotice = seller.isEnabled ? t('setting.payment.seller.enabled') : sellerPending
  const yearOptions = Array.from({ length: nowDate.year - SALES_START_YEAR + 1 }, (_, i) => String(nowDate.year - i)).map((y) => ({ label: t('setting.payment.sales.year', { year: y }), value: y }))

  const handleChange = () => router.push('/setting/payment/change')

  const handleMethod = async () => {
    setIsMethodLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentMethod({ locale })
    if (ret.isErr()) {
      setIsMethodLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleSellerOnboard = async () => {
    setIsSellerLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentSellerOnboard({ locale })
    if (ret.isErr()) {
      setIsSellerLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  const handleYear = (e: ChangeEvent<HTMLSelectElement>) => setYear(e.target.value)

  const handleSales = async () => {
    setIsSalesLoading(true)
    const ret = await getPaymentSellerSales(Number(year))
    setIsSalesLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Get), true)
      return
    }
    const sales = ret.value
    if (sales.length === 0) {
      handleToast('setting.payment.sales.empty', false)
      return
    }
    const header = [
      t('setting.payment.sales.occurredAt'),
      t('setting.payment.sales.entryType'),
      t('setting.payment.sales.paymentType'),
      t('setting.payment.sales.amount'),
      t('setting.payment.sales.fee'),
      t('setting.payment.sales.earning'),
      t('setting.payment.sales.currency'),
    ]
    const rows = sales.map((s) => [
      datetimeLocal(s.occurredAt).replace('T', ' '),
      t(s.entryType === 'Sale' ? 'setting.payment.sales.sale' : 'setting.payment.sales.refund'),
      t(s.paymentType === 'Subscription' ? 'setting.payment.sales.subscription' : 'setting.payment.sales.oneTime'),
      amountText(s.amount, s.currency),
      amountText(s.fee, s.currency),
      amountText(s.earning, s.currency),
      s.currency,
    ])
    downloadCsv(`myus-sales-${year}.csv`, [header, ...rows])
  }

  const handleRevoke = async () => {
    handleLoading(true)
    const ret = await deletePaymentSubscriptionCancel()
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(t('setting.payment.revoked'), false)
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingMypage })
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentSubscription })
  }

  return (
    <Main metaTitle={t('setting.payment.title')} size="m">
      <div className={style.payment}>
        <CurrentBanner planName={currentPlan} notice={notice} />

        <div className={style.plans}>
          {purchasable.map((plan) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              price={priceMap.get(plan.name)}
              active={currentPlan === plan.name}
            />
          ))}
        </div>

        <Link href="/menu/guide#plan" className={style.detail_link} isNewTab>
          {t('setting.payment.detail.open')}
        </Link>

        {!isPaid && <CurrencyNotice isPaid={isPaid} />}

        {isCanceled && (
          <div className={style.actions}>
            <Button color="green" name={t('setting.payment.revoke')} loading={loading} onClick={handleRevoke} />
            <Button color="blue" name={t('setting.payment.method')} loading={isMethodLoading} onClick={handleMethod} />
          </div>
        )}

        {!isCanceled && (
          <div className={style.actions}>
            <Button color="green" name={t('setting.payment.change')} onClick={handleChange} />
            {isPaid && <Button color="blue" name={t('setting.payment.method')} loading={isMethodLoading} onClick={handleMethod} />}
          </div>
        )}

        {(seller.isAvailable || seller.isRegistered) && (
          <section className={style.seller}>
            <div className={style.seller_text}>
              <h2 className={style.seller_title}>{t('setting.payment.seller.title')}</h2>
              <p className={style.seller_notice}>{sellerNotice}</p>
            </div>
            {!seller.isEnabled && (
              <Button
                color="blue"
                name={seller.isRegistered ? t('setting.payment.seller.continue') : t('setting.payment.seller.register')}
                loading={isSellerLoading}
                onClick={handleSellerOnboard}
              />
            )}
          </section>
        )}

        {seller.isRegistered && (
          <section className={style.seller}>
            <div className={style.seller_text}>
              <h2 className={style.seller_title}>{t('setting.payment.sales.title')}</h2>
              <p className={style.seller_notice}>{t('setting.payment.sales.description')}</p>
            </div>
            <div className={style.sales_actions}>
              <SelectBox value={year} options={yearOptions} size="s" onChange={handleYear} />
              <Button color="blue" name={t('action.download')} loading={isSalesLoading} onClick={handleSales} />
            </div>
          </section>
        )}

        <footer className={style.footer}>
          <p className={style.notice}>{t('setting.payment.renewalNotice')}</p>
          <nav className={style.links}>
            <Link href="/menu/userpolicy" className={style.link}>
              {t('menu.userpolicy.title')}
            </Link>
            <Link href="/menu/privacy" className={style.link}>
              {t('menu.privacy.title')}
            </Link>
            <Link href="/menu/commerce" className={style.link}>
              {t('menu.commerce.title')}
            </Link>
          </nav>
        </footer>
      </div>
    </Main>
  )
}
