import { useRef, useState, createContext } from 'react'
import { useTranslation } from 'react-i18next'
import { isTranslationKey } from 'lib/i18n'

export interface ToastAction {
  name: string
  href: string
}

export interface ToastContextValue {
  toast: {
    content: string
    isError: boolean
    isToast: boolean
    action?: ToastAction
    setIsToast: React.Dispatch<React.SetStateAction<boolean>>
  }
  handleToast: (content: string, isError: boolean, action?: ToastAction) => void
}

export const ToastContext = createContext<ToastContextValue | undefined>(undefined)

interface Props {
  children: React.ReactNode
}

export function ToastProvider(props: Props): React.JSX.Element {
  const { children } = props

  const { t, i18n } = useTranslation()
  const [content, setContent] = useState<string>('')
  const [isError, setIsError] = useState<boolean>(false)
  const [isToast, setIsToast] = useState<boolean>(false)
  const [action, setAction] = useState<ToastAction>()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleToast = (content: string, isError: boolean, action?: ToastAction): void => {
    setContent(isTranslationKey(i18n, content) ? t(content) : content)
    setIsError(isError)
    setAction(action)
    setIsToast(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setIsToast(false), 5000)
  }

  const toast = { content, isError, isToast, action, setIsToast }
  const value = { toast, handleToast }

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}
