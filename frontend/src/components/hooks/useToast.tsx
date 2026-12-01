import { useContext } from 'react'
import { ToastContext, ToastContextValue } from 'components/provider/ToastProvider'

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast は ToastProvider の中で使う')
  return context
}
