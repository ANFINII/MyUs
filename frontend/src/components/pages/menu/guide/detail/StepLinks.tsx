import { useTranslation } from 'react-i18next'
import { Locale } from 'utils/constants/enum'
import { GuideLinkKey, guideLinks } from 'utils/constants/guide'
import { useRouter } from 'components/hooks/useRouter'
import TextLink from 'components/widgets/TextLink'
import style from './Detail.module.scss'

interface Props {
  links: readonly GuideLinkKey[]
}

export default function GuideStepLinks(props: Props): React.JSX.Element {
  const { links } = props

  const router = useRouter()
  const { t } = useTranslation()

  const locale = router.locale === Locale.En ? Locale.En : Locale.Ja

  return (
    <div className={style.refs}>
      <span>{t('menu.guide.external.label')}</span>
      {links.map((link) => (
        <TextLink key={link} href={guideLinks[link][locale]} isNewTab>
          {t(`menu.guide.external.links.${link}`)}
        </TextLink>
      ))}
    </div>
  )
}
