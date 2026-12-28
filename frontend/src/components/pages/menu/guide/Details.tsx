import { useTranslation } from 'react-i18next'
import { Locale } from 'utils/constants/enum'
import { guideLinks, GuideLinkKey } from 'utils/constants/guide'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import TextLink from 'components/widgets/TextLink'
import style from './Guide.module.scss'

interface Props {
  id: string
  title: string
  items: Record<string, string>
  links?: Partial<Record<string, readonly GuideLinkKey[]>>
  isNumbered?: boolean
}

export default function GuideDetails(props: Props): React.JSX.Element {
  const { id, title, items, links, isNumbered = false } = props

  const router = useRouter()
  const { t } = useTranslation()

  const locale = router.locale === Locale.En ? Locale.En : Locale.Ja

  return (
    <details id={id} open={router.hash === id} className={style.details}>
      <summary>{title}</summary>
      <ul className={cx(isNumbered && style.numbered)}>
        {Object.entries(items).map(([key, text]) => (
          <li key={key}>
            {text}
            {links?.[key] && (
              <div className={style.refs}>
                <span>{t('menu.guide.external.label')}</span>
                {links[key].map((link) => (
                  <TextLink key={link} href={guideLinks[link][locale]} isNewTab>
                    {t(`menu.guide.external.links.${link}`)}
                  </TextLink>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {links && <p>{t('menu.guide.external.notice')}</p>}
    </details>
  )
}
