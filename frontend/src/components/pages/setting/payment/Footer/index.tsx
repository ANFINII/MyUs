import { useTranslation } from 'react-i18next'
import TextLink from 'components/widgets/TextLink'
import style from './Footer.module.scss'

export default function PaymentFooter(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <footer className={style.footer}>
      <p className={style.notice}>{t('setting.payment.renewalNotice')}</p>
      <nav className={style.links}>
        <TextLink href="/menu/userpolicy" className={style.link}>
          {t('menu.userpolicy.title')}
        </TextLink>
        <TextLink href="/menu/privacy" className={style.link}>
          {t('menu.privacy.title')}
        </TextLink>
        <TextLink href="/menu/commerce" className={style.link}>
          {t('menu.commerce.title')}
        </TextLink>
      </nav>
    </footer>
  )
}
