import GUIDE_IMAGE_SIZES from 'utils/constants/guideImage.json'
import { toLocale } from 'utils/functions/convert'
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

  const locale = toLocale(router.locale)

  const image = `${name}_${locale}`
  const sizes: Record<string, { width: string; height: string } | undefined> = GUIDE_IMAGE_SIZES

  return <LightBox {...sizes[image]} src={`/image/guide/${image}.jpg`} alt={alt} className={cx(style.shot, isNarrow && style.narrow)} isScroll />
}
