import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import style from '../Menu.module.scss'

export default function Privacy(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title={t('menu.privacy.title')} type="table" size="l" isFooter={false}>
      <article className={style.legal}>
        <section>
          <h2>{t('menu.privacy.collect.title')}</h2>
          <p>{t('menu.privacy.collect.p1')}</p>
          <p>{t('menu.privacy.collect.p2')}</p>
          <p>{t('menu.privacy.collect.p3')}</p>
          <p>{t('menu.privacy.collect.p4')}</p>
          <p>{t('menu.privacy.collect.p5')}</p>
          <p>{t('menu.privacy.collect.p6')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.purpose.title')}</h2>
          <p>{t('menu.privacy.purpose.p1')}</p>
          <p>{t('menu.privacy.purpose.p2')}</p>
          <p>{t('menu.privacy.purpose.p3')}</p>
          <p>{t('menu.privacy.purpose.p4')}</p>
          <p>{t('menu.privacy.purpose.p5')}</p>
          <p>{t('menu.privacy.purpose.p6')}</p>
          <p>{t('menu.privacy.purpose.p7')}</p>
          <p>{t('menu.privacy.purpose.p8')}</p>
          <p>{t('menu.privacy.purpose.p9')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.thirdParty.title')}</h2>
          <p>{t('menu.privacy.thirdParty.p1')}</p>
          <p>{t('menu.privacy.thirdParty.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.external.title')}</h2>
          <p>{t('menu.privacy.external.p1')}</p>
          <p>{t('menu.privacy.external.p2')}</p>
          <p>{t('menu.privacy.external.p3')}</p>
          <p>{t('menu.privacy.external.p4')}</p>
          <p>{t('menu.privacy.external.p5')}</p>
          <p>{t('menu.privacy.external.p6')}</p>
          <p>{t('menu.privacy.external.p7')}</p>
          <p>{t('menu.privacy.external.p8')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.security.title')}</h2>
          <p>{t('menu.privacy.security.p1')}</p>
          <p>{t('menu.privacy.security.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.request.title')}</h2>
          <p>{t('menu.privacy.request.p1')}</p>
          <p>{t('menu.privacy.request.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.change.title')}</h2>
          <p>{t('menu.privacy.change.p1')}</p>
          <p>{t('menu.privacy.change.p2')}</p>
          <p>{t('menu.privacy.change.p3')}</p>
        </section>
        <section>
          <h2>{t('menu.privacy.contact.title')}</h2>
          <p>{t('menu.privacy.contact.p1')}</p>
          <p>{t('menu.privacy.contact.p2')}</p>
        </section>
      </article>
    </Main>
  )
}
