import { Locale } from 'utils/constants/enum'
import { useRouter } from 'components/hooks/useRouter'
import GuideShot from './Shot'

interface Props {
  name: string
  alt: string
}

export default function ScreenShot(props: Props): React.JSX.Element {
  const { name, alt } = props

  const router = useRouter()

  const locale = router.locale === Locale.En ? Locale.En : Locale.Ja

  return <GuideShot src={`/image/guide/${name}_${locale}.jpg`} alt={alt} isWide />
}
