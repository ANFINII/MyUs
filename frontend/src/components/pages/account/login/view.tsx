import { ChangeEvent, FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { postLogin } from 'api/internal/auth'
import { LoginIn } from 'api/schema/auth'
import { FetchError } from 'utils/constants/enum'
import { useApiError } from 'components/hooks/useApiError'
import { useLoading } from 'components/hooks/useLoading'
import { useRequired } from 'components/hooks/useRequired'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import Password from 'components/parts/Input/Password'
import Logo from 'components/parts/Logo'
import VStack from 'components/parts/Stack/Vertical'
import style from '../Account.module.scss'

export default function Login(): React.JSX.Element {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { loading, handleLoading } = useLoading()
  const { error, validate } = useRequired()
  const { message, handleError } = useApiError()
  const [values, setValues] = useState<LoginIn>({ username: '', password: '' })

  const handleProfile = () => router.push('/setting/profile')
  const handleReset = () => router.push('/account/reset')
  const handleSignup = () => router.push('/account/signup/email')
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => setValues({ ...values, [e.target.name]: e.target.value })

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading) return
    const { username, password } = values
    if (!validate({ username, password })) return
    handleLoading(true)
    const request = { username, password }
    const ret = await postLogin(request)
    handleLoading(false)
    if (ret.isErr()) {
      const message = ret.error.message
      handleError(FetchError.Error, message)
      return
    }
    queryClient.clear()
    await updateUser()
    handleProfile()
  }

  return (
    <Main title={t('status.login')} size="s" isFooter>
      <article className={style.account}>
        <form method="POST" action="" className={style.form} onSubmit={handleSubmit}>
          <div className={style.welcome}>
            <Logo isWhiteBg className={style.logo} />
            <h1 className={style.title}>{t('welcome')}</h1>
          </div>
          <div className={style.message}>
            {message && (
              <Alert type="error" isPlain className={style.error}>{message}</Alert>
            )}
          </div>

          <VStack gap="8">
            <Input type="text" name="username" placeholder={t('account.login.username')} error={error} required onChange={handleInput} />
            <Password name="password" placeholder={t('account.form.password')} error={error} onChange={handleInput} />
            <p className={style.password_reset} onClick={handleReset}>
              {t('account.reset.title')}
            </p>
          </VStack>

          <VStack gap="12" className="mv_40">
            <Button name={t('status.login')} color="blue" size="l" type="submit" loading={loading} />
            <Button name={t('account.signup.title')} color="green" size="l" onClick={handleSignup} />
          </VStack>
        </form>
      </article>
    </Main>
  )
}
