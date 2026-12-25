import { useTranslation } from 'react-i18next'
import cx from 'utils/functions/cx'
import { isMemberLocked } from 'utils/functions/media/common'
import { useMediaAside } from 'components/hooks/useMediaAside'
import MemberGate from 'components/widgets/MemberGate'
import style from './Common.module.scss'

interface Props {
  isPublished: boolean
  isTheater?: boolean
  media?: React.ComponentProps<typeof MemberGate>['media']
  children: React.ReactNode
}

export default function MediaDetail(props: Props): React.JSX.Element {
  const { isPublished, isTheater = false, media, children } = props

  const { t } = useTranslation()
  const { isAside } = useMediaAside()

  const isLocked = !!media && isMemberLocked(media)
  const isGrid = isAside && isPublished && !isTheater && !!media
  const content = media ? <MemberGate media={media} className={cx(isGrid && style.aside)}>{children}</MemberGate> : children

  return <article className={cx(isGrid && !isLocked && style.aside)}>{isPublished ? content : <h2 className={style.unpublished}>{t('mediaDetail.unpublished')}</h2>}</article>
}
