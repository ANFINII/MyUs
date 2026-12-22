import { useTranslation } from 'react-i18next'
import { postSignupEmail } from 'api/internal/auth'
import { useRouter } from 'components/hooks/useRouter'
import { useSendMail } from 'components/hooks/useSendMail'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import VStack from 'components/parts/Stack/Vertical'
import TextLink from 'components/widgets/TextLink'
import style from '../../Account.module.scss'

export default function SignupEmail(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { loading, error, message, handleInput, handleSubmit } = useSendMail(postSignupEmail)

  const handleBack = () => router.push('/account/login')

  return (
    <Main metaTitle={t('account.signup.title')} size="s" isFooter>
      <article className={style.account}>
        <form method="POST" action="" className={style.form} onSubmit={handleSubmit}>
          <h1 className={style.signup_title}>{t('account.signup.title')}</h1>
          <div className={style.message}>
            {message && (
              <Alert type="error" isPlain className={style.error}>{message}</Alert>
            )}
          </div>
          <VStack gap="8">
            <Input type="email" name="email" placeholder={t('account.form.email')} error={error} maxLength={255} required onChange={handleInput} />
            <Alert type="info">
              {t('account.signup.emailNotice')}
              <br />
              {t('account.signup.expiry')}
            </Alert>
          </VStack>

          <div className={style.agreement}>
            <p>{t('account.signup.agreement')}</p>
            <nav className={style.links}>
              <TextLink href="/menu/userpolicy" className={style.link}>
                {t('menu.userpolicy.title')}
              </TextLink>
              <TextLink href="/menu/privacy" className={style.link}>
                {t('menu.privacy.title')}
              </TextLink>
            </nav>
          </div>

          <VStack gap="12" className="mv_40">
            <Button name={t('account.form.send')} color="green" size="l" type="submit" loading={loading} />
            <Button name={t('status.back')} color="blue" size="l" onClick={handleBack} />
          </VStack>
        </form>
      </article>
    </Main>
  )
}
