import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import IconInfo from 'components/parts/Icon/Info'
import style from './SectionHeader.module.scss'

interface Props {
  detail: ChatDetail
  onContent: () => void
}

export default function SectionHeader(props: Props): React.JSX.Element {
  const { detail, onContent } = props

  const { t } = useTranslation()

  return (
    <div className={style.chat_section_header}>
      <h1 title={detail.title}>{detail.title}</h1>
      <button type="button" className={style.detail} title={t('message.detail')} onClick={onContent}>
        <IconInfo size="20" type="line" />
      </button>
    </div>
  )
}
