import { useTranslation } from 'react-i18next'
import MemberGate from 'components/widgets/MemberGate'
import style from './Common.module.scss'

interface Props {
  isPublished: boolean
  media?: React.ComponentProps<typeof MemberGate>['media']
  children: React.ReactNode
}

export default function MediaDetail(props: Props): React.JSX.Element {
  const { isPublished, media, children } = props

  const { t } = useTranslation()

  const content = media ? <MemberGate media={media}>{children}</MemberGate> : children

  return <article>{isPublished ? content : <h2 className={style.unpublished}>{t('mediaDetail.unpublished')}</h2>}</article>
}
