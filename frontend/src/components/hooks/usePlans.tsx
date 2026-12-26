import { Plan } from 'types/internal/payment'
import { plans } from 'utils/constants/plan'
import { useLiveEnabled } from 'components/hooks/useLiveEnabled'

export function usePlans(): Plan[] {
  const isLiveEnabled = useLiveEnabled()

  if (isLiveEnabled) return plans
  return plans.map((plan) => ({ ...plan, features: plan.features.filter((feature) => feature.key !== 'live') }))
}
