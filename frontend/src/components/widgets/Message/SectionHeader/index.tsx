import { useTranslation } from 'react-i18next'
import { ChatDetail } from 'types/internal/media/output'
import Button from 'components/parts/Button'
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
      <Button size="s" name={t('message.detail')} className={style.detail} onClick={onContent} />
    </div>
  )
}
