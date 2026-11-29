import { useTranslation } from 'react-i18next'
import Main from 'components/layout/Main'
import style from '../Menu.module.scss'

export default function UserPolicy(): React.JSX.Element {
  const { t } = useTranslation()

  return (
    <Main title={t('menu.userpolicy.title')} type="table" size="l" isFooter={false}>
      <article className={style.legal}>
        <p>{t('menu.userpolicy.intro.p1')}</p>
        <section>
          <h2>{t('menu.userpolicy.article1.title')}</h2>
          <p>{t('menu.userpolicy.article1.p1')}</p>
          <p>{t('menu.userpolicy.article1.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article2.title')}</h2>
          <p>{t('menu.userpolicy.article2.p1')}</p>
          <p>{t('menu.userpolicy.article2.p2')}</p>
          <p>{t('menu.userpolicy.article2.p3')}</p>
          <p>{t('menu.userpolicy.article2.p4')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article3.title')}</h2>
          <p>{t('menu.userpolicy.article3.p1')}</p>
          <p>{t('menu.userpolicy.article3.p2')}</p>
          <p>{t('menu.userpolicy.article3.p3')}</p>
          <p>{t('menu.userpolicy.article3.p4')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article4.title')}</h2>
          <p>{t('menu.userpolicy.article4.p1')}</p>
          <p>{t('menu.userpolicy.article4.p2')}</p>
          <p>{t('menu.userpolicy.article4.p3')}</p>
          <p>{t('menu.userpolicy.article4.p4')}</p>
          <p>{t('menu.userpolicy.article4.p5')}</p>
          <p>{t('menu.userpolicy.article4.p6')}</p>
          <p>{t('menu.userpolicy.article4.p7')}</p>
          <p>{t('menu.userpolicy.article4.p8')}</p>
          <p>{t('menu.userpolicy.article4.p9')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article5.title')}</h2>
          <p>{t('menu.userpolicy.article5.p1')}</p>
          <p>{t('menu.userpolicy.article5.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article6.title')}</h2>
          <p>{t('menu.userpolicy.article6.p1')}</p>
          <p>{t('menu.userpolicy.article6.p2')}</p>
          <p>{t('menu.userpolicy.article6.p3')}</p>
          <p>{t('menu.userpolicy.article6.p4')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article7.title')}</h2>
          <p>{t('menu.userpolicy.article7.p1')}</p>
          <p>{t('menu.userpolicy.article7.p2')}</p>
          <p>{t('menu.userpolicy.article7.p3')}</p>
          <p>{t('menu.userpolicy.article7.p4')}</p>
          <p>{t('menu.userpolicy.article7.p5')}</p>
          <p>{t('menu.userpolicy.article7.p6')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article8.title')}</h2>
          <p>{t('menu.userpolicy.article8.p1')}</p>
          <p>{t('menu.userpolicy.article8.p2')}</p>
          <p>{t('menu.userpolicy.article8.p3')}</p>
          <p>{t('menu.userpolicy.article8.p4')}</p>
          <p>{t('menu.userpolicy.article8.p5')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article9.title')}</h2>
          <p>{t('menu.userpolicy.article9.p1')}</p>
          <p>{t('menu.userpolicy.article9.p2')}</p>
          <p>{t('menu.userpolicy.article9.p3')}</p>
          <p>{t('menu.userpolicy.article9.p4')}</p>
          <p>{t('menu.userpolicy.article9.p5')}</p>
          <p>{t('menu.userpolicy.article9.p6')}</p>
          <p>{t('menu.userpolicy.article9.p7')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article10.title')}</h2>
          <p>{t('menu.userpolicy.article10.p1')}</p>
          <p>{t('menu.userpolicy.article10.p2')}</p>
          <p>{t('menu.userpolicy.article10.p3')}</p>
          <p>{t('menu.userpolicy.article10.p4')}</p>
          <p>{t('menu.userpolicy.article10.p5')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article11.title')}</h2>
          <p>{t('menu.userpolicy.article11.p1')}</p>
          <p>{t('menu.userpolicy.article11.p2')}</p>
        </section>
        <section>
          <h2>{t('menu.userpolicy.article12.title')}</h2>
          <p>{t('menu.userpolicy.article12.p1')}</p>
          <p>{t('menu.userpolicy.article12.p2')}</p>
        </section>
      </article>
    </Main>
  )
}
