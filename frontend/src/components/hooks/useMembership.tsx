import { useQuery } from '@tanstack/react-query'
import { paymentMembershipQuery } from 'lib/query/options'
import { postPaymentMembershipCheckout } from 'api/internal/payment'
import { PaymentMembershipOut } from 'api/schema/payment'
import { usePayment } from 'components/hooks/usePayment'

interface OutProps {
  data: PaymentMembershipOut | undefined
  isLoading: boolean
  loading: boolean
  handleLoading: (loading: boolean) => void
  handleJoin: () => Promise<void>
}

export function useMembership(channelUlid: string): OutProps {
  const { loading, handleLoading, handlePayment } = usePayment()
  const membership = useQuery(paymentMembershipQuery(channelUlid))

  const handleJoin = () => handlePayment((locale) => postPaymentMembershipCheckout({ channelUlid, locale }))

  return { data: membership.data, isLoading: membership.isLoading, loading, handleLoading, handleJoin }
}
