import { useTranslation } from 'react-i18next'
import { aiAnalyticsSections } from 'utils/functions/common'
import { AiAnalyticsTarget, useAi } from 'components/hooks/useAi'
import { useAnalytics } from 'components/hooks/useAnalytics'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import Link from 'components/parts/Link'
import style from '../Analytics.module.scss'

interface Props {
  target: AiAnalyticsTarget
}

export default function AnalyticsAi(props: Props): React.JSX.Element {
  const { target } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { periodItems } = useAnalytics()
  const { isAsking, aiAnalytics, handleAiAnalytics } = useAi()

  const handleAsk = async () => await handleAiAnalytics(target)

  const sections = aiAnalytics ? aiAnalyticsSections(aiAnalytics.text) : []
  const range = target.type === 'compare' || target.params.countedFrom === undefined ? undefined : `${target.params.countedFrom}〜${target.params.countedTo}`
  const period = target.type === 'compare' ? undefined : (range ?? periodItems.find((item) => item.key === target.params.period)?.label)

  return (
    <section className={style.section}>
      <div className={style.section_head}>
        <div className={style.ai_title}>
          <IconAi size="1.25em" className={style.ai_icon} />
          <h2 className={style.section_title}>{t('manage.analytics.ai')}</h2>
          {aiAnalytics && <span className={style.ai_provider}>{aiAnalytics.provider}</span>}
        </div>
        {user.isAiConnected && <Button name={t(aiAnalytics ? 'manage.analytics.aiRetry' : 'manage.analytics.aiAsk')} color={aiAnalytics ? 'white' : 'purple'} size="s" loading={isAsking} onClick={handleAsk} />}
      </div>
      {!user.isAiConnected && (
        <div className={style.ai_hint}>
          <span>{t('manage.analytics.aiHint')}</span>
          <Link href="/setting/custom" className={style.ai_link}>
            {t('manage.analytics.aiSetting')}
          </Link>
        </div>
      )}
      {aiAnalytics && (
        <div className={style.ai_text}>
          {sections.length === 0 && <p className={style.ai_raw}>{aiAnalytics.text}</p>}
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
      )}
      {aiAnalytics && (
        <p className={style.ai_note}>
          {period ? `${period}。` : ''}
          {t('manage.analytics.aiNote')}
        </p>
      )}
    </section>
  )
}
