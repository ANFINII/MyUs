import { useTranslation } from 'react-i18next'
import { GuideLinkKey } from 'utils/constants/guide'
import cx from 'utils/functions/cx'
import { usePlans } from 'components/hooks/usePlans'
import Main from 'components/layout/Main'
import Link from 'components/parts/Link'
import Toc from 'components/widgets/Toc'
import TocBar from 'components/widgets/Toc/Bar'
import CollectGuide from './CollectGuide'
import GuideDetails from './Details'
import MediaGuide from './MediaGuide'
import PlanCompare from './PlanCompare'
import GuideSection from './Section'
import style from './Guide.module.scss'

const NAV_KEYS = ['start', 'media', 'collect', 'support', 'connect', 'ai', 'plan', 'faq'] as const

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
  { key: 'membership', media: 'all' },
] as const

const SUPPORT_NOTES = ['begin', 'seller', 'sale', 'currency', 'after', 'membershipOpen', 'membership', 'advertiseApply', 'adShare'] as const
const SUPPORT_NUMBERED: readonly string[] = ['seller', 'sale', 'membershipOpen', 'advertiseApply', 'adShare']
const CONNECT_KEYS = ['follow', 'subscribe', 'comment', 'share', 'notice', 'searchTag', 'quip', 'related', 'watch', 'advertise'] as const
const AI_KEYS = ['gemini', 'openai', 'claude', 'connect'] as const
const FAQ_KEYS = ['encode', 'bitrate', 'loudness', 'picture', 'resume', 'cancel'] as const
const HERO_IMAGES = ['hero_audio_list', 'hero_picture_detail', 'hero_video_list'] as const

const SELLER_LINKS: Record<string, readonly GuideLinkKey[]> = { i1: ['stripeStart'], i7: ['stripeBank', 'stripePostBank'], i8: ['stripeDocument'] }

const AI_LINKS: Partial<Record<(typeof AI_KEYS)[number], Record<string, readonly GuideLinkKey[]>>> = {
  gemini: { i1: ['geminiKey'], i2: ['geminiBilling'], i3: ['geminiKeyHelp'] },
  openai: { i1: ['openaiKey'], i2: ['openaiBilling'], i3: ['openaiKeyHelp'] },
  claude: { i1: ['claudeKey'], i2: ['claudeBilling'], i3: ['claudeKeyHelp'] },
}

export default function Guide(): React.JSX.Element {
  const { t } = useTranslation()
  const plans = usePlans()

  const comparePlans = [...plans.filter((plan) => plan.name === 'Free'), ...plans.filter((plan) => plan.name !== 'Free')]
  const headings = NAV_KEYS.map((key) => ({ id: key, level: 1, text: t(`menu.guide.${key}.nav`) }))

  return (
    <Main metaTitle={t('menu.guide.title')} size="l">
      <TocBar title={t('menu.guide.title')} headings={headings} />
      <header className={style.hero} data-origin="My Idea Know Us">
        <div>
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
        <Toc headings={headings} className={style.toc} />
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
                          <td>{media === 'all' ? t('menu.guide.support.table.allMedia') : t(`menu.guide.media.${media}.label`)}</td>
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
                  <GuideDetails
                    key={key}
                    id={`support_${key}`}
                    title={t(`menu.guide.support.${key}.title`)}
                    items={t(`menu.guide.support.${key}.items`, { returnObjects: true })}
                    links={key === 'seller' ? SELLER_LINKS : undefined}
                    isNumbered={SUPPORT_NUMBERED.includes(key)}
                  />
                ))}
              </div>
            </div>
          </GuideSection>

          <GuideSection id="connect" eyebrow={t('menu.guide.connect.eyebrow')} title={t('menu.guide.connect.title')} lead={t('menu.guide.connect.lead')}>
            <div className={style.connect}>
              {CONNECT_KEYS.map((key) => (
                <div key={key} className={cx(style.connect_item, key === 'quip' && style.wide)}>
                  <div>
                    <h3>{t(`menu.guide.connect.items.${key}.title`)}</h3>
                    <p>{t(`menu.guide.connect.items.${key}.text`)}</p>
                  </div>
                  {key === 'quip' && <img loading="lazy" src="/image/guide/quip_list.jpg" alt={t('menu.guide.connect.items.quip.title')} width="1208" height="680" className={style.connect_shot} />}
                </div>
              ))}
            </div>
          </GuideSection>

          <GuideSection id="ai" eyebrow={t('menu.guide.ai.eyebrow')} title={t('menu.guide.ai.title')} lead={t('menu.guide.ai.lead')} isExpand>
            {AI_KEYS.map((key) => (
              <GuideDetails key={key} id={`ai_${key}`} title={t(`menu.guide.ai.${key}.title`)} items={t(`menu.guide.ai.${key}.items`, { returnObjects: true })} links={AI_LINKS[key]} isNumbered />
            ))}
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
            <div className={style.plan_apply}>
              <GuideDetails id="plan_apply" title={t('menu.guide.plan.apply.title')} items={t('menu.guide.plan.apply.items', { returnObjects: true })} isNumbered />
            </div>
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
