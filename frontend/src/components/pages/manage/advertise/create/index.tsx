import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdvertisesQuery, paymentAdPriceQuery } from 'lib/query/options'
import { AD_PRICE_PARAMS } from 'utils/functions/advertise'
import AdvertiseCreate from './view'

export default function AdvertiseCreatePage(): React.JSX.Element {
  const { data: advertises } = useSuspenseQuery(manageAdvertisesQuery({}))
  const { data: price } = useSuspenseQuery(paymentAdPriceQuery(AD_PRICE_PARAMS))

  return <AdvertiseCreate advertises={advertises} price={price} />
}
