import { useTranslation } from 'react-i18next'
import { GuideGroupKey, GuideKey, GuideSectionKey, guideSections } from 'utils/constants/guide'
import { useGuide } from 'components/hooks/useGuide'

interface OutProps {
  key: GuideSectionKey
  groups: { key: GuideGroupKey; title: string; keys: GuideKey[] }[]
}

export function useGuideSearch(search: string): OutProps[] {
  const { t } = useTranslation()
  const pages = useGuide()

  const word = search.trim().toLowerCase()
  const isMatch = (key: GuideKey, group: string) => `${group} ${JSON.stringify(pages[key])}`.toLowerCase().includes(word)

  return guideSections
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
}
