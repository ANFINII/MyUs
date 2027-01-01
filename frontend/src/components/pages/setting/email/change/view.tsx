import { ChangeEvent, FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { postEmailChangeSend } from 'api/internal/auth'
import { EmailChangeSendIn } from 'api/schema/auth'
import { FetchError } from 'utils/constants/enum'
import { toLocale } from 'utils/functions/convert'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import Password from 'components/parts/Input/Password'
import VStack from 'components/parts/Stack/Vertical'
import style from '../../Setting.module.scss'

interface Props {
  email: string
}

export default function EmailChange(props: Props): React.JSX.Element {
  const { email } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const [values, setValues] = useState<EmailChangeSendIn>({ email: '', password: '', locale: toLocale(router.locale) })

  const handleBack = () => router.push('/setting/profile/edit')
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    const { email, password, locale } = values
    if (!validate({ email, password })) return
    handleLoading(true)
    const request: EmailChangeSendIn = { email, password, locale }
    const ret = await postEmailChangeSend(request)
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    handleToast(t('account.form.mailSent'), false)
  }

  return (
    <Main title={t('setting.email.title')} size="s" isFooter>
      <article className={style.article_pass}>
        <form method="POST" action="" className={style.form_account} onSubmit={handleSubmit}>
          <VStack gap="8">
            <Input value={email} type="email" disabled />
            <Input value={values.email} type="email" name="email" placeholder={t('setting.email.new')} error={error} autoComplete="off" maxLength={255} required onChange={handleInput} />
            <Password value={values.password} name="password" placeholder={t('setting.password.old')} error={error} autoComplete="new-password" onChange={handleInput} />
            <Alert type="info">{t('setting.email.notice')}</Alert>
          </VStack>

          <VStack gap="12" className="mv_40">
            <Button name={t('account.form.send')} color="green" size="l" type="submit" loading={loading} />
            <Button name={t('status.back')} color="blue" size="l" onClick={handleBack} />
          </VStack>
        </form>
      </article>
    </Main>
  )
}
