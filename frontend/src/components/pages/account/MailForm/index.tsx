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
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import VStack from 'components/parts/Stack/Vertical'
import style from '../Account.module.scss'

interface Props {
  title: string
  titleClass?: string
  notice: React.ReactNode
  children?: React.ReactNode
  onSend: (request: SignupEmailIn) => Promise<ApiOut<void>>
}

export default function MailForm(props: Props): React.JSX.Element {
  const { title, titleClass, notice, children, onSend } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { message, handleError } = useApiError()
  const [email, setEmail] = useState<string>('')

  const handleBack = () => router.push('/account/login')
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

  return (
    <Main metaTitle={title} size="s" isFooter>
      <article className={style.account}>
        <form method="POST" action="" className={style.form} onSubmit={handleSubmit}>
          <h1 className={titleClass}>{title}</h1>
          <div className={style.message}>
            {message && (
              <Alert type="error" isPlain className={style.error}>{message}</Alert>
            )}
          </div>
          <VStack gap="8">
            <Input type="email" name="email" placeholder={t('account.form.email')} error={error} maxLength={255} required onChange={handleInput} />
            <Alert type="info">{notice}</Alert>
          </VStack>

          {children}

          <VStack gap="12" className="mv_40">
            <Button name={t('account.form.send')} color="green" size="l" type="submit" loading={loading} />
            <Button name={t('status.back')} color="blue" size="l" onClick={handleBack} />
          </VStack>
        </form>
      </article>
    </Main>
  )
}
