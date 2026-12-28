import { guideSections } from 'utils/constants/guide'
import { guidePath } from 'utils/functions/common'
import { useRouter } from 'components/hooks/useRouter'
import Custom404 from 'components/widgets/Status/Custom404'
import GuideDetail from './view'

export default function GuideDetailPage(): React.JSX.Element {
  const router = useRouter()
  const path = `/menu/guide/${String(router.query.key ?? '')}`

  const section = guideSections.find((s) => s.groups.some((group) => group.pages.some((key) => guidePath(key) === path)))
  const group = section?.groups.find((g) => g.pages.some((key) => guidePath(key) === path))
  const guideKey = group?.pages.find((key) => guidePath(key) === path)
  if (!section || !group || !guideKey) return <Custom404 />

  return <GuideDetail key={guideKey} section={section} group={group} guideKey={guideKey} />
}
