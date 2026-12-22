import { ChangeEvent, FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiOut } from 'lib/error'
import { SignupEmailIn } from 'api/schema/auth'
import { FetchError } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'

interface OutProps {
  loading: boolean
  error?: string
  message: string
  handleInput: (e: ChangeEvent<HTMLInputElement>) => void
  handleSubmit: (e: FormEvent) => Promise<void>
}

export function useSendMail(onSend: (request: SignupEmailIn) => Promise<ApiOut<void>>): OutProps {
  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { message, handleError } = useApiError()
  const [email, setEmail] = useState<string>('')

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    if (!validate({ email })) return
    handleLoading(true)
    const locale = toLocale(router.locale)
    const ret = await onSend({ email, locale })
    handleLoading(false)
    if (ret.isErr()) {
      handleError(FetchError.Error, ret.error.message)
      return
    }
    handleToast(t('account.form.mailSent'), false)
  }

  return { loading, error, message, handleInput, handleSubmit }
}
