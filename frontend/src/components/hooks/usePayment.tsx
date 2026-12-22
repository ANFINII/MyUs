import { ApiOut, errorMessage } from 'lib/error'
import { PaymentCheckoutOut } from 'api/schema/payment'
import { FetchError, Locale } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  loading: boolean
  handleLoading: (loading: boolean) => void
  handlePayment: (onPayment: (locale: Locale) => Promise<ApiOut<PaymentCheckoutOut>>) => Promise<void>
}

export function usePayment(): OutProps {
  const router = useRouter()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()

  const handlePayment = async (onPayment: (locale: Locale) => Promise<ApiOut<PaymentCheckoutOut>>) => {
    handleLoading(true)
    const ret = await onPayment(toLocale(router.locale))
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    router.push(ret.value.url)
  }

  return { loading, handleLoading, handlePayment }
}
