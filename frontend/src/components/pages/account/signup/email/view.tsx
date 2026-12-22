import { useTranslation } from 'react-i18next'
import { postSignupEmail } from 'api/internal/auth'
import TextLink from 'components/widgets/TextLink'
import MailForm from '../../MailForm'
import style from '../../Account.module.scss'

export default function SignupEmail(): React.JSX.Element {
  const { t } = useTranslation()

  const notice = (
    <>
      {t('account.signup.emailNotice')}
      <br />
      {t('account.signup.expiry')}
    </>
  )

  return (
    <MailForm title={t('account.signup.title')} titleClass={style.signup_title} notice={notice} onSend={postSignupEmail}>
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
    </MailForm>
  )
}
