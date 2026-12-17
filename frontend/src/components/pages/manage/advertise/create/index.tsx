import { useSuspenseQuery } from '@tanstack/react-query'
import { manageAdvertisesQuery, paymentAdPriceQuery } from 'lib/query/options'
import { AD_PRICE_PARAMS } from 'utils/functions/advertise'
import ManageAdvertiseCreate from './view'

export default function ManageAdvertiseCreatePage(): React.JSX.Element {
  const { data: advertises } = useSuspenseQuery(manageAdvertisesQuery({}))
  const { data: price } = useSuspenseQuery(paymentAdPriceQuery(AD_PRICE_PARAMS))

  return <ManageAdvertiseCreate advertises={advertises} price={price} />
}
