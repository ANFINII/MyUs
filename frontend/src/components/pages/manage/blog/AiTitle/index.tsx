import { useTranslation } from 'react-i18next'
import { AiProvider } from 'utils/constants/enum'
import { useAi } from 'components/hooks/useAi'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import style from './AiTitle.module.scss'

interface Props {
  richtext: string
  provider?: AiProvider
  onTitle: (title: string) => void
  onContent: (content: string) => void
}

export default function AiTitle(props: Props): React.JSX.Element {
  const { richtext, provider, onTitle, onContent } = props

  const { t } = useTranslation()
  const { isAsking, aiBlogTitle, handleAiBlogTitle } = useAi({ provider })

  const handleSuggest = () => handleAiBlogTitle(richtext)

  return (
    <div className={style.ai_title}>
      <div className={style.head}>
        <IconAi size="14" />
        <span className={style.label}>{t('manage.blog.aiTitle')}</span>
        <Button name={t('manage.blog.aiTitleSuggest')} color="purple" size="s" disabled={richtext === ''} loading={isAsking} onClick={handleSuggest} />
      </div>
      {aiBlogTitle && (
        <div className={style.result}>
          {aiBlogTitle.titles.map((title) => (
            <button key={title} type="button" className={style.title} onClick={() => onTitle(title)}>
              {title}
            </button>
          ))}
          <p className={style.content}>{aiBlogTitle.content}</p>
          <Button name={t('manage.blog.aiContentApply')} size="s" className={style.apply} onClick={() => onContent(aiBlogTitle.content)} />
        </div>
      )}
      <p className={style.note}>{t('manage.blog.aiTitleNote')}</p>
    </div>
  )
}
