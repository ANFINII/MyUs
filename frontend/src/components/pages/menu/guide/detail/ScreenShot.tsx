import { Locale } from 'utils/constants/enum'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import LightBox from 'components/widgets/LightBox'
import style from './Detail.module.scss'

interface Props {
  name: string
  alt: string
  isNarrow?: boolean
}

export default function ScreenShot(props: Props): React.JSX.Element {
  const { name, alt, isNarrow = false } = props

  const router = useRouter()

  const locale = router.locale === Locale.En ? Locale.En : Locale.Ja

  return <LightBox src={`/image/guide/${name}_${locale}.jpg`} alt={alt} className={cx(style.shot, isNarrow && style.narrow)} isScroll />
}
