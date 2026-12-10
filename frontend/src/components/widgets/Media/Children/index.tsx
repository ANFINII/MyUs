import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { relationQuery } from 'lib/query/options'
import { MediaPath } from 'utils/constants/enum'
import { capitalize } from 'utils/functions/common'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import style from './Children.module.scss'

interface Props {
  mediaPath: MediaPath
  mediaUlid: string
}

export default function MediaChildren(props: Props): React.JSX.Element {
  const { mediaPath, mediaUlid } = props

  const { t } = useTranslation()
  const { data } = useQuery(relationQuery(capitalize(mediaPath), mediaUlid))

  if (!data || data.count === 0) return <></>

  return (
    <Link href={`/media/relation/${mediaPath}/${mediaUlid}`} className={style.button}>
      <span className={style.text}>{t('media.relation.view')}</span>
      <IconChevron size="12" weight="medium" type="right" />
    </Link>
  )
}
