import { useTranslation } from 'react-i18next'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import style from '../Result.module.scss'

export default function PaymentSuccess(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()

  const handleBack = () => router.push('/setting/payment')

  return (
    <Main metaTitle={t('setting.payment.successTitle')} size="s">
      <div className={style.result}>
        <h1 className={style.title}>{t('setting.payment.successHeading')}</h1>
        <p className={style.message}>
          {t('setting.payment.thanks')}
          <br />
          {t('setting.payment.reflect')}
        </p>
        <Button color="blue" name={t('setting.payment.backToPlans')} onClick={handleBack} />
      </div>
    </Main>
  )
}
