import { useQuery } from '@tanstack/react-query'
import { liveConfigQuery } from 'lib/query/options'

export function useLiveEnabled(): boolean {
  const { data } = useQuery(liveConfigQuery())

  return data?.isEnabled ?? false
}
