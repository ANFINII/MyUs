import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { manageAnalyticsAiHistoryQuery } from 'lib/query/options'
import { aiAnalyticsSections } from 'utils/functions/common'
import { datetimeLocal } from 'utils/functions/datetime'
import { AiAnalyticsTarget, aiHistoryParams, useAi } from 'components/hooks/useAi'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import AiProviderSelect from 'components/widgets/AiProviderSelect'
import AnalyticsSection from '../Section'
import style from '../Analytics.module.scss'

interface Props {
  target: AiAnalyticsTarget
}

export default function AnalyticsAi(props: Props): React.JSX.Element {
  const { target } = props

  const { t } = useTranslation()
  const router = useRouter()
  const { user } = useUser()
  const { periodItems } = useAnalytics()
  const { isAsking, aiProvider, aiProviders, aiAnalytics, isAiSaved, handleAiProvider, handleAiAnalytics, handleAiHistorySave, handleAiHistoryDelete } = useAi()
  const { data: histories = [] } = useQuery(manageAnalyticsAiHistoryQuery(aiHistoryParams(target)))

  const handleAsk = async () => await handleAiAnalytics(target)
  const handleSave = async () => await handleAiHistorySave(target)
  const handleDelete = (ulid: string) => async () => await handleAiHistoryDelete(target, ulid)

  const renderText = (text: string) => {
    const sections = aiAnalyticsSections(text)
    return (
      <div className={style.ai_text}>
        {sections.length === 0 && <p className={style.ai_raw}>{text}</p>}
        {sections.map((section) => (
          <div key={section.head} className={style.ai_block}>
            <span className={style.ai_head}>{section.head}</span>
            <ul className={style.ai_list}>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }
  const range = target.type === 'compare' || target.params.countedFrom === undefined ? undefined : `${target.params.countedFrom}〜${target.params.countedTo}`
  const period = target.type === 'compare' ? undefined : (range ?? periodItems.find((item) => item.key === target.params.period)?.label)

  return (
    <AnalyticsSection
      title={t('manage.analytics.ai')}
      icon={<IconAi size="1.25em" className={style.ai_icon} />}
      badge={aiAnalytics && <span className={style.ai_provider}>{aiAnalytics.provider}</span>}
      head={
        user.isAiConnected && (
          <>
            <AiProviderSelect value={aiProvider} providers={aiProviders} color="purple" className={style.ai_select} onChange={handleAiProvider} />
            <Button
              name={t(aiAnalytics ? 'manage.analytics.aiRetry' : 'manage.analytics.aiAsk')}
              color={aiAnalytics ? 'white' : 'purple'}
              size="s"
              loading={isAsking}
              onClick={handleAsk}
            />
          </>
        )
      }
    >
      {!user.isAiConnected && (
        <div className={style.ai_hint}>
          <span>{t('manage.analytics.aiHint')}</span>
          <Button name={t('manage.analytics.aiSetting')} color="purple" size="s" onClick={() => router.push('/setting/custom')} />
        </div>
      )}
      {aiAnalytics && renderText(aiAnalytics.text)}
      {aiAnalytics && (
        <div className={style.ai_foot}>
          <p className={style.ai_note}>
            {period ? `${period}。` : ''}
            {t('manage.analytics.aiNote')}
          </p>
          <Button name={t('action.save')} size="s" disabled={isAiSaved} onClick={handleSave} />
        </div>
      )}
      {histories.length > 0 && (
        <div className={style.ai_histories}>
          <span className={style.ai_head}>{t('manage.analytics.aiHistory')}</span>
          {histories.map((history) => (
            <div key={history.ulid} className={style.ai_history}>
              <div className={style.ai_history_head}>
                <span className={style.ai_note}>{datetimeLocal(history.createdAt).replace('T', ' ')}</span>
                <span className={style.ai_provider}>{history.provider}</span>
                <Button name={t('action.delete')} size="s" onClick={handleDelete(history.ulid)} />
              </div>
              {renderText(history.text)}
            </div>
          ))}
        </div>
      )}
    </AnalyticsSection>
  )
}
