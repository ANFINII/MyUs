import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdsQuery, paymentAdPriceQuery } from 'lib/query/options'
import { AD_PRICE_PARAMS } from 'utils/functions/advertise'
import AdCreate from './view'

export default function AdCreatePage(): React.JSX.Element {
  const { data: advertises } = useSuspenseQuery(manageAdsQuery({}))
  const { data: price } = useSuspenseQuery(paymentAdPriceQuery(AD_PRICE_PARAMS))

  return <AdCreate advertises={advertises} price={price} />
}
