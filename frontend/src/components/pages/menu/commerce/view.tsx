import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import Divide from 'components/parts/Divide'

const items = ['seller', 'representative', 'address', 'phone', 'email', 'price', 'extraFee', 'payment', 'paymentTiming', 'delivery', 'cancel', 'environment'] as const

export default function Commerce(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title={t('menu.commerce.title')} type="table" size="l" isFooter={false}>
      <article className="article_userpolicy">
        {items.map((item, index) => (
          <Fragment key={item}>
            {index > 0 && <Divide />}
            <h2>{t(`menu.commerce.${item}.label`)}</h2>
            <p>{t(`menu.commerce.${item}.content`)}</p>
          </Fragment>
        ))}
      </article>
    </Main>
  )
}
