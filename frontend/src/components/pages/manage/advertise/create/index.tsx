import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdvertisesQuery, paymentAdvertisePriceQuery } from 'lib/query/options'
import { ADVERTISE_PRICE_PARAMS } from 'utils/functions/advertise'
import AdvertiseCreate from './view'

export default function AdvertiseCreatePage(): React.JSX.Element {
  const { data: advertises } = useSuspenseQuery(manageAdvertisesQuery({}))
  const { data: price } = useSuspenseQuery(paymentAdvertisePriceQuery(ADVERTISE_PRICE_PARAMS))

  return <AdvertiseCreate advertises={advertises} price={price} />
}
