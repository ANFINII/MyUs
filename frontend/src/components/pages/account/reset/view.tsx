import { useTranslation } from 'react-i18next'
import { postPasswordResetEmail } from 'api/internal/auth'
import { useRouter } from 'components/hooks/useRouter'
import { useSendMail } from 'components/hooks/useSendMail'
import Main from 'components/layout/Main'
import Alert from 'components/parts/Alert'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import VStack from 'components/parts/Stack/Vertical'
import style from '../Account.module.scss'

export default function Reset(): React.JSX.Element {
  const router = useRouter()
  const { t } = useTranslation()
  const { loading, error, message, handleInput, handleSubmit } = useSendMail(postPasswordResetEmail)

  const handleBack = () => router.push('/account/login')

  return (
    <Main metaTitle={t('account.reset.title')} size="s" isFooter>
      <article className={style.account}>
        <form method="POST" action="" className={style.form} onSubmit={handleSubmit}>
          <h1 className={style.title}>{t('account.reset.title')}</h1>
          <div className={style.message}>
            {message && (
              <Alert type="error" isPlain className={style.error}>{message}</Alert>
            )}
          </div>
          <VStack gap="8">
            <Input type="email" name="email" placeholder={t('account.form.email')} error={error} maxLength={255} required onChange={handleInput} />
            <Alert type="info">{t('account.reset.emailNotice')}</Alert>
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
