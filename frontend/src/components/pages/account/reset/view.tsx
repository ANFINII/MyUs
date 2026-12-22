import { useTranslation } from 'react-i18next'
import { postPasswordResetEmail } from 'api/internal/auth'
import MailForm from '../MailForm'
import style from '../Account.module.scss'

export default function Reset(): React.JSX.Element {
  const { t } = useTranslation()

  return <MailForm title={t('account.reset.title')} titleClass={style.title} notice={t('account.reset.emailNotice')} onSend={postPasswordResetEmail} />
}
