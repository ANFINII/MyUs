import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GuideKey, guideSections } from 'utils/constants/guide'
import { guidePath } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useGuide } from 'components/hooks/useGuide'
import Main from 'components/layout/Main'
import IconChevron from 'components/parts/Icon/Chevron'
import IconSearch from 'components/parts/Icon/Search'
import Link from 'components/parts/Link'
import style from './Guide.module.scss'

export default function Guide(): React.JSX.Element {
  const { t } = useTranslation()
  const pages = useGuide()
  const [search, setSearch] = useState<string>('')

  const word = search.trim().toLowerCase()
  const isMatch = (key: GuideKey, group: string) => `${group} ${JSON.stringify(pages[key])}`.toLowerCase().includes(word)

  const sections = guideSections
    .map((section) => ({
      key: section.key,
      groups: section.groups
        .map((group) => {
          const title = t(`menu.guide.groups.${group.key}`)
          return { key: group.key, title, keys: group.pages.filter((key) => isMatch(key, title)) }
        })
        .filter((group) => group.keys.length > 0),
    }))
    .filter((section) => section.groups.length > 0)

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)

  return (
    <Main metaTitle={t('menu.guide.title')} size="l">
      <header className={style.hero} data-origin="My Idea Know Us">
        <h1>{t('menu.guide.heading')}</h1>
        <p>{t('menu.guide.lead')}</p>
        <label className={style.search}>
          <IconSearch size="16" />
          <input type="search" value={search} placeholder={t('menu.guide.search')} aria-label={t('menu.guide.search')} onChange={handleSearch} />
        </label>
      </header>

      {sections.map((section) => (
        <section key={section.key} className={style.section}>
          <h2>{t(`menu.guide.sections.${section.key}`)}</h2>
          <div className={style.cards}>
            {section.groups.map((group) => {
              const isRow = word === '' && group.key === 'aiCompany'
              return (
                <div key={group.key} className={cx(style.card, (isRow || group.keys.length > 3) && style.wide, isRow && style.row)}>
                  <h3>{group.title}</h3>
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
