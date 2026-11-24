export interface ErrorOut {
  message: string
}

export interface Option {
  label: string
  value: string
}

export interface MetaType {
  description?: string
  url?: string
  locale?: string
  siteName?: string
  canonical?: string
}

export interface ToastType {
  content?: string
  isError?: boolean
  isToast?: boolean
  setIsToast?: React.Dispatch<React.SetStateAction<boolean>>
}

export type StackGap = '0' | '0.5' | '1' | '2' | '2.5' | '3' | '4' | '5' | '6' | '8' | '10' | '12'
