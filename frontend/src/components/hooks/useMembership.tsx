import { useQuery } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { paymentMembershipQuery } from 'lib/query/options'
import { postPaymentMembershipCheckout } from 'api/internal/payment'
import { PaymentMembershipOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  data: PaymentMembershipOut | undefined
  isLoading: boolean
  loading: boolean
  handleLoading: (loading: boolean) => void
  handleJoin: () => Promise<void>
}

export function useMembership(channelUlid: string): OutProps {
  const router = useRouter()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const membership = useQuery(paymentMembershipQuery(channelUlid))

  const handleJoin = async () => {
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await postPaymentMembershipCheckout({ channelUlid, locale })
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  return { data: membership.data, isLoading: membership.isLoading, loading, handleLoading, handleJoin }
}
