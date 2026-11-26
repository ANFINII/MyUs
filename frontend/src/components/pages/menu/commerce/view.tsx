import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'
import style from '../Menu.module.scss'

const sellerItems = ['seller', 'representative', 'address', 'phone'] as const
const items = ['email', 'price', 'extraFee', 'payment', 'paymentTiming', 'delivery', 'cancel', 'environment'] as const

export default function Commerce(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title={t('menu.commerce.title')} type="table" size="l" isFooter={false}>
      <article className={style.legal}>
        <h2>{t('menu.commerce.seller.label')}</h2>
        <ul>
          {sellerItems.map((item) => (
            <li key={item}>{t(`menu.commerce.seller.${item}`)}</li>
          ))}
        </ul>
        <p>{t('menu.commerce.seller.content')}</p>
        {items.map((item) => (
          <Fragment key={item}>
            <Divide />
            <h2>{t(`menu.commerce.${item}.label`)}</h2>
            <p>{t(`menu.commerce.${item}.content`)}</p>
          </Fragment>
        ))}
      </article>
    </Main>
  )
}
