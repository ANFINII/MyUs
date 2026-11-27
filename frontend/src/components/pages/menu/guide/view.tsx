import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { plans } from 'utils/constants/plan'
import cx from 'utils/functions/cx'
import Main from 'components/layout/Main'
import Link from 'components/parts/Link'
import CollectGuide from './CollectGuide'
import style from './Guide.module.scss'
import MediaGuide from './MediaGuide'
import PlanCompare from './PlanCompare'
import GuideSection from './Section'

const NAV_KEYS = ['start', 'media', 'collect', 'support', 'connect', 'plan', 'faq'] as const
const STEPS = [
  { key: 'signup', href: '/account/signup' },
  { key: 'mypage', href: '/setting/mypage' },
  { key: 'post', href: '/manage' },
  { key: 'deliver', href: '/setting/payment' },
] as const
const SUPPORT_ROWS = [
  { key: 'hires', media: 'audio' },
  { key: 'blog', media: 'blog' },
  { key: 'comic', media: 'comic' },
  { key: 'picture', media: 'picture' },
  { key: 'chat', media: 'chat' },
] as const
const SUPPORT_NOTES = ['begin', 'currency', 'after'] as const
const CONNECT_KEYS = ['follow', 'subscribe', 'comment', 'notice', 'searchTag', 'advertise'] as const
const FAQ_KEYS = ['encode', 'bitrate', 'loudness', 'picture', 'resume', 'cancel'] as const
const HERO_IMAGES = ['hero_audio_list', 'hero_picture_detail', 'hero_video_list'] as const

type NavKey = (typeof NAV_KEYS)[number]

export default function Guide(): React.JSX.Element {
  const { t } = useTranslation()
  const [active, setActive] = useState<NavKey>(NAV_KEYS[0])

  const comparePlans = [...plans.filter((plan) => plan.name === 'Free'), ...plans.filter((plan) => plan.name !== 'Free')]

  const progress = ((NAV_KEYS.indexOf(active) + 1) / NAV_KEYS.length) * 100

  const handleNav = (key: NavKey) => () => document.getElementById(key)?.scrollIntoView({ behavior: 'smooth' })

  useEffect(() => {
    const handleScroll = (e: Event) => {
      const scroller = e.target instanceof HTMLElement ? e.target : document.documentElement
      const isBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 5
      const passed = NAV_KEYS.filter((key) => (document.getElementById(key)?.getBoundingClientRect().top ?? Infinity) < window.innerHeight * 0.3)
      setActive(isBottom ? 'faq' : (passed.at(-1) ?? 'start'))
    }
    document.addEventListener('scroll', handleScroll, true)
    return () => document.removeEventListener('scroll', handleScroll, true)
  }, [])

  return (
    <Main metaTitle={t('menu.guide.title')} size="l" isFooter>
      <header className={style.hero} data-origin="My Idea Know Us">
        <div className={style.hero_text}>
          <div className={style.eyebrow}>{t('menu.guide.eyebrow')}</div>
          <h1>{t('menu.guide.heading')}</h1>
          <p>{t('menu.guide.lead')}</p>
          <div className={style.points}>
            {Object.values(t('menu.guide.points', { returnObjects: true })).map((point) => (
              <span key={point}>{point}</span>
            ))}
          </div>
        </div>
        <div className={style.collage} aria-hidden="true">
          {HERO_IMAGES.map((name) => (
            <img key={name} src={`/image/guide/${name}.jpg`} alt="" />
          ))}
        </div>
      </header>

      <div className={style.body}>
        <nav className={style.toc}>
          <p className={style.toc_title}>{t('menu.guide.toc')}</p>
          {NAV_KEYS.map((key) => (
            <button key={key} type="button" className={cx(key === active && style.active)} onClick={handleNav(key)}>
              {t(`menu.guide.${key}.nav`)}
            </button>
          ))}
          <div className={style.progress}>
            <span style={{ width: `${progress}%` }} />
          </div>
        </nav>
        <div className={style.content}>
          <GuideSection id="start" eyebrow={t('menu.guide.start.eyebrow')} title={t('menu.guide.start.title')} lead={t('menu.guide.start.lead')}>
            <ol className={style.steps}>
              {STEPS.map(({ key, href }) => (
                <li key={key} className={style.step}>
                  <h3>{t(`menu.guide.start.steps.${key}.title`)}</h3>
                  <p>{t(`menu.guide.start.steps.${key}.text`)}</p>
                  <Link href={href} className={style.step_link}>
                    {t(`menu.guide.start.steps.${key}.link`)}
                  </Link>
                </li>
              ))}
            </ol>
          </GuideSection>

          <GuideSection id="media" eyebrow={t('menu.guide.media.eyebrow')} title={t('menu.guide.media.title')} lead={t('menu.guide.media.lead')} isExpand>
            <MediaGuide />
          </GuideSection>

          <GuideSection id="collect" eyebrow={t('menu.guide.collect.eyebrow')} title={t('menu.guide.collect.title')} lead={t('menu.guide.collect.lead')} isExpand>
            <CollectGuide />
          </GuideSection>

          <GuideSection id="support" eyebrow={t('menu.guide.support.eyebrow')} title={t('menu.guide.support.title')} lead={t('menu.guide.support.lead')} isExpand>
            <div className={style.support}>
              <div className={style.share}>
                <div className={style.share_rate}>
                  85<small>%</small>
                </div>
                <p>{t('menu.guide.support.share')}</p>
                <div className={style.meter}>
                  <span />
                </div>
                <div className={style.meter_label}>
                  <span>{t('menu.guide.support.creator')}</span>
                  <span>{t('menu.guide.support.platform')}</span>
                </div>
              </div>
              <div className={style.support_body}>
                <div className={style.table_box}>
                  <table className={style.table}>
                    <thead>
                      <tr>
                        <th>{t('menu.guide.support.table.what')}</th>
                        <th>{t('menu.guide.support.table.media')}</th>
                        <th>{t('menu.guide.support.table.can')}</th>
                        <th>{t('menu.guide.support.table.price')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {SUPPORT_ROWS.map(({ key, media }) => (
                        <tr key={key}>
                          <td>{t(`menu.guide.support.rows.${key}.what`)}</td>
                          <td>{t(`menu.guide.media.${media}.label`)}</td>
                          <td>{t(`menu.guide.support.rows.${key}.can`)}</td>
                          <td>{t(`menu.guide.support.rows.${key}.price`)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className={style.advertise}>
                  <h3>{t('menu.guide.support.advertise.title')}</h3>
                  <p>{t('menu.guide.support.advertise.text')}</p>
                  <p className={style.advertise_price}>{t('menu.guide.support.advertise.price')}</p>
                  <p className={style.advertise_note}>{t('menu.guide.support.advertise.note')}</p>
                </div>
                {SUPPORT_NOTES.map((key) => (
                  <details key={key} className={style.details}>
                    <summary>{t(`menu.guide.support.${key}.title`)}</summary>
                    <ul>
                      {Object.values(t(`menu.guide.support.${key}.items`, { returnObjects: true })).map((text) => (
                        <li key={text}>{text}</li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </div>
          </GuideSection>

          <GuideSection id="connect" eyebrow={t('menu.guide.connect.eyebrow')} title={t('menu.guide.connect.title')} lead={t('menu.guide.connect.lead')}>
            <div className={style.connect}>
              {CONNECT_KEYS.map((key) => (
                <div key={key} className={style.connect_item}>
                  <h3>{t(`menu.guide.connect.items.${key}.title`)}</h3>
                  <p>{t(`menu.guide.connect.items.${key}.text`)}</p>
                </div>
              ))}
            </div>
          </GuideSection>

          <GuideSection
            id="plan"
            eyebrow={t('menu.guide.plan.eyebrow')}
            title={t('menu.guide.plan.title')}
            lead={t('menu.guide.plan.lead')}
            action={
              <Link href="/setting/payment" className={style.head_link}>
                {t('menu.guide.plan.link')}
              </Link>
            }
          >
            <PlanCompare plans={comparePlans} />
          </GuideSection>

          <GuideSection id="faq" eyebrow={t('menu.guide.faq.eyebrow')} title={t('menu.guide.faq.title')} isExpand>
            <div className={style.faq}>
              {FAQ_KEYS.map((key) => (
                <details key={key} className={style.details}>
                  <summary>{t(`menu.guide.faq.items.${key}.q`)}</summary>
                  <p>{t(`menu.guide.faq.items.${key}.a`)}</p>
                </details>
              ))}
            </div>
          </GuideSection>
        </div>
      </div>
    </Main>
  )
}
