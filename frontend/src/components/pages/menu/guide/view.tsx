import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { guidePath } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useGuide } from 'components/hooks/useGuide'
import { useGuideSearch } from 'components/hooks/useGuideSearch'
import Main from 'components/layout/Main'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import GuideGroupIcon from './GroupIcon'
import GuideSearch from './Search'
import style from './Guide.module.scss'

export default function Guide(): React.JSX.Element {
  const { t } = useTranslation()
  const pages = useGuide()
  const [search, setSearch] = useState<string>('')
  const sections = useGuideSearch(search)

  return (
    <Main metaTitle={t('menu.guide.title')} size="l">
      <header className={style.hero} data-origin="My Idea Know Us">
        <h1>{t('menu.guide.heading')}</h1>
        <p>{t('menu.guide.lead')}</p>
        <GuideSearch value={search} className={style.search} onChange={setSearch} />
      </header>

      {sections.map((section) => (
        <section key={section.key} id={section.key} className={style.section}>
          <h2>{t(`menu.guide.sections.${section.key}`)}</h2>
          <div className={style.cards}>
            {section.groups.map((group) => {
              const isRow = search.trim() === '' && group.key === 'aiCompany'
              return (
                <div key={group.key} className={cx(style.card, (isRow || group.keys.length > 3) && style.wide, isRow && style.row)}>
                  <h3>
                    <span className={style.icon}>
                      <GuideGroupIcon group={group.key} size="16" />
                    </span>
                    {group.title}
                  </h3>
                  <ul>
                    {group.keys.map((key) => (
                      <li key={key}>
                        <Link href={guidePath(key)} className={style.link}>
                          {pages[key].title}
                          <IconChevron size="12" type="right" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>
      ))}
      {sections.length === 0 && <p className={style.empty}>{t('menu.guide.empty')}</p>}
    </Main>
  )
}
