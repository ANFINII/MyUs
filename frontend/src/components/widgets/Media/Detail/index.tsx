import { useTranslation } from 'react-i18next'
import style from './Common.module.scss'

interface Props {
  isPublish: boolean
  children: React.ReactNode
}

export default function MediaDetail(props: Props): React.JSX.Element {
  const { isPublish, children } = props

  const { t } = useTranslation()

  return <article>{isPublish ? children : <h2 className={style.unpublished}>{t('mediaDetail.unpublished')}</h2>}</article>
}
