import { useTranslation } from 'react-i18next'
import { GuideFolds } from 'types/internal/guide'
import { GuideGroupKey, GuideKey, guideNeeds, guideNexts, guideSections, guideStepLinks, guideStepShots } from 'utils/constants/guide'
import { guidePath } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useGuide } from 'components/hooks/useGuide'
import Main from 'components/layout/Main'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import TextLink from 'components/widgets/TextLink'
import GuideExtra from './Extra'
import GuideNav from './Nav'
import PriceTable from './PriceTable'
import SaleMedia from './SaleMedia'
import ScreenShot from './ScreenShot'
import GuideStepLinks from './StepLinks'
import style from './Detail.module.scss'
import GuideGroupIcon from '../GroupIcon'

type Section = (typeof guideSections)[number]

interface Props {
  section: Section
  group: Section['groups'][number]
  guideKey: GuideKey
  folds: GuideFolds
  onFold: (key: GuideGroupKey, isOpen: boolean) => void
}

export default function GuideDetail(props: Props): React.JSX.Element {
  const { section, group, guideKey, folds, onFold } = props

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
        <GuideNav guideKey={guideKey} groupKey={group.key} folds={folds} onFold={onFold} />

        <article className={style.article}>
          <nav className={style.crumb} aria-label={t('menu.guide.crumb')}>
            <TextLink href="/menu/guide">{t('menu.guide.title')}</TextLink>
            <IconChevron size="10" type="right" />
            <TextLink href={`/menu/guide#${section.key}`}>{t(`menu.guide.sections.${section.key}`)}</TextLink>
            <IconChevron size="10" type="right" />
            <span>{t(`menu.guide.groups.${group.key}`)}</span>
          </nav>
          <div className={style.title}>
            <span className={style.icon}>
              <GuideGroupIcon group={group.key} size="20" />
            </span>
            <h1>{title}</h1>
          </div>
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
