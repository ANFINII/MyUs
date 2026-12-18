import { metaTitle } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'

interface Props {
  title?: string
  owner?: string
  description?: string
  url?: string
  locale?: string
  siteName?: string
  canonical?: string
}

export default function Meta(props: Props): React.JSX.Element {
  const { title, owner, description, url, locale, siteName, canonical } = props

  const router = useRouter()

  const text = metaTitle(router.pathname, { title, owner })
  const pageTitle = text ? `${text} | MyUs` : 'MyUs'

  return (
    <>
      <title>{pageTitle}</title>
      <meta property="og:title" content={pageTitle} />
      <meta property="og:type" content="website" />
      {description && <meta name="description" content={description} />}
      {canonical && <link rel="canonical" href={canonical} />}
      {description && <meta property="og:description" content={description} />}
      {url && <meta property="og:url" content={url} />}
      {locale && <meta property="og:locale" content={locale} />}
      {siteName && <meta property="og:site_name" content={siteName} />}
    </>
  )
}
