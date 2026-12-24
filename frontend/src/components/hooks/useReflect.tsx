import { useEffect, useEffectEvent, useState } from 'react'
import { QueryKey, useQueryClient } from '@tanstack/react-query'
import { useToast } from 'components/hooks/useToast'

const REFLECT_INTERVAL_MS = 3000
const REFLECT_LIMIT = 10

export function useReflect(isPaid: boolean, queryKey: QueryKey): boolean {
  const queryClient = useQueryClient()
  const { handleToast } = useToast()
  const [count, setCount] = useState<number>(0)

  const isReflecting = isPaid && count <= REFLECT_LIMIT

  const handleReflect = useEffectEvent(async () => {
    if (count === REFLECT_LIMIT) handleToast('purchase.delayed', true)
    else await queryClient.invalidateQueries({ queryKey })
    setCount(count + 1)
  })

  useEffect(() => {
    if (!isReflecting) return
    const timer = setTimeout(() => handleReflect(), REFLECT_INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [isReflecting, count])

  return isReflecting
}
