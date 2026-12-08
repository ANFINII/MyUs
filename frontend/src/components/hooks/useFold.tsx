import { useState } from 'react'

interface OutProps<T extends string> {
  isAllClosed: boolean
  isOpen: (key: T) => boolean
  handleToggle: (key: T) => () => void
  handleToggleAll: () => void
}

export function useFold<T extends string>(keys: readonly T[]): OutProps<T> {
  const [closeds, setCloseds] = useState<T[]>([])

  const isAllClosed = keys.every((key) => closeds.includes(key))
  const isOpen = (key: T) => !closeds.includes(key)
  const handleToggle = (key: T) => () => setCloseds(isOpen(key) ? [...closeds, key] : closeds.filter((closed) => closed !== key))
  const handleToggleAll = () => setCloseds(isAllClosed ? [] : [...keys])

  return { isAllClosed, isOpen, handleToggle, handleToggleAll }
}
