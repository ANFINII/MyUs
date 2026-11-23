import { useTranslation } from 'react-i18next'
import Link from 'components/parts/Link'
import style from '../Payment.module.scss'

interface Props {
  isPaid: boolean
}

export default function CurrencyNotice(props: Props): React.JSX.Element {
  const { isPaid } = props

  const { t } = useTranslation()

  return (
    <p className={style.currency}>
      {isPaid ? (
        t('setting.payment.currencyBySubscription')
      ) : (
        <>
          {t('setting.payment.currencyByCountry')}
          <Link href="/setting/profile/edit" className={style.currency_link}>
            {t('setting.payment.changeCountry')}
          </Link>
        </>
      )}
    </p>
  )
}
