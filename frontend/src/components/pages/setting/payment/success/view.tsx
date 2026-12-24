import { useTranslation } from 'react-i18next'
import { queryKeys } from 'lib/query/keys'
import { UserMypageOut } from 'api/schema/user/setting'
import { useReflect } from 'components/hooks/useReflect'
import { useRouter } from 'components/hooks/useRouter'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import style from '../Result.module.scss'

interface Props {
  mypage: UserMypageOut
}

export default function PaymentSuccess(props: Props): React.JSX.Element {
  const { mypage } = props

  const isFree = mypage.plan === 'Free'

  const router = useRouter()
  const { t } = useTranslation()
  const isReflecting = useReflect(isFree, queryKeys.settingMypage)

  const reflect = t(isReflecting ? 'setting.payment.reflecting' : 'setting.payment.reflect')

  const handleBack = () => router.push('/setting/payment')

  return (
    <Main metaTitle={t('setting.payment.successTitle')} size="s">
      <div className={style.result}>
        <h1 className={style.title}>{t('setting.payment.successHeading')}</h1>
        <p className={style.message}>
          {t('setting.payment.thanks')}
          <br />
          {isFree ? reflect : t('setting.payment.reflected', { name: mypage.plan })}
        </p>
        <Button name={t('setting.payment.backToPlans')} color="blue" onClick={handleBack} />
      </div>
    </Main>
  )
}
