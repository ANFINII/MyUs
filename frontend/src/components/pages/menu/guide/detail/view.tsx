import { useTranslation } from 'react-i18next'
import { GuideKey, guideNeeds, guideNexts, guideSections, guideStepLinks, guideStepShots } from 'utils/constants/guide'
import { guidePath } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useGuide } from 'components/hooks/useGuide'
import Main from 'components/layout/Main'
import Link from 'components/parts/Link'
import TextLink from 'components/widgets/TextLink'
import GuideExtra from './Extra'
import PriceTable from './PriceTable'
import SaleMedia from './SaleMedia'
import ScreenShot from './ScreenShot'
import GuideStepLinks from './StepLinks'
import style from './Detail.module.scss'

type Section = (typeof guideSections)[number]

interface Props {
  section: Section
  group: Section['groups'][number]
  guideKey: GuideKey
}

export default function GuideDetail(props: Props): React.JSX.Element {
  const { section, group, guideKey } = props

  const { t } = useTranslation()
  const pages = useGuide()

  const { title, lead, need = {}, steps = {}, termsTitle, terms = {}, tips = {}, media, liveSteps = {}, liveTips = {} } = pages[guideKey]
  const needLinks = guideNeeds[guideKey]
  const stepLinks = guideStepLinks[guideKey]
  const stepShots = guideStepShots[guideKey]
  const stepItems = [...Object.entries(steps), ...Object.entries(liveSteps).map(([key, text]) => [`live_${key}`, text] as const)]
  const tipItems = [...Object.values(tips), ...Object.values(liveTips)]

  return (
    <Main metaTitle={`${title} - ${t('menu.guide.title')}`} size="l">
      <div className={style.detail}>
        <nav className={style.nav} aria-label={t('menu.guide.title')}>
          {section.groups.map((g) => (
            <div key={g.key}>
              <h2>{t(`menu.guide.groups.${g.key}`)}</h2>
              {g.pages.map((key) => (
                <Link key={key} href={guidePath(key)} className={cx(style.nav_link, key === guideKey && style.active)}>
                  {pages[key].title}
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <article className={style.article}>
          <div className={style.crumb}>
            <TextLink href="/menu/guide">
              {t('menu.guide.title')}
            </TextLink>
            <span>{t(`menu.guide.sections.${section.key}`)}</span>
            <span>{t(`menu.guide.groups.${group.key}`)}</span>
          </div>
          <h1>{title}</h1>
          <p className={style.lead}>{lead}</p>

          {Object.keys(need).length > 0 && (
            <div className={style.note}>
              <h2>{t('menu.guide.need')}</h2>
              <ul>
                {Object.entries(need).map(([key, text]) => {
                  const link = needLinks?.[key]
                  return (
                    <li key={key}>
                      {link ? <TextLink href={guidePath(link)}>{text}</TextLink> : text}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <GuideExtra guideKey={guideKey} />

          {stepItems.length > 0 && (
            <>
              <h2>{group.key === 'media' ? t('menu.guide.howto') : t('menu.guide.steps')}</h2>
              <ol className={style.steps}>
                {stepItems.map(([key, text]) => (
                  <li key={key}>
                    {text}
                    {stepLinks?.[key] && <GuideStepLinks links={stepLinks[key]} />}
                    {media && key === 's4' && <SaleMedia texts={media} />}
                    {stepShots?.[key] && (
                      <div className={style.shots}>
                        {stepShots[key].map((name) => (
                          <ScreenShot key={name} name={name} alt={title} />
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}

          {termsTitle && <h2>{termsTitle}</h2>}
          {Object.keys(terms).length > 0 && (
            <dl className={cx(style.terms, guideKey === 'manageView' && style.numbered)}>
              {Object.entries(terms).map(([key, { name, text }]) => (
                <div key={key}>
                  <dt>{name}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          )}

          {media && <PriceTable />}

          {tipItems.length > 0 && (
            <div className={style.note}>
              <h2>{t('menu.guide.tips')}</h2>
              <ul>
                {tipItems.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </div>
          )}

          {stepLinks && <p className={style.notice}>{t('menu.guide.external.notice')}</p>}

          <h2>{t('menu.guide.next')}</h2>
          <div className={style.nexts}>
            {guideNexts[guideKey].map((key) => (
              <Link key={key} href={guidePath(key)} className={style.next}>
                <b>{pages[key].title}</b>
                <span>{pages[key].lead}</span>
              </Link>
            ))}
          </div>
        </article>
      </div>
    </Main>
  )
}
