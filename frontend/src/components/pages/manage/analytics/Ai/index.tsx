import { useTranslation } from 'react-i18next'
import { AnalyticsIn } from 'api/schema/analytics'
import { useAi } from 'components/hooks/useAi'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import style from '../Analytics.module.scss'

interface Props {
  params: AnalyticsIn
}

export default function AnalyticsAi(props: Props): React.JSX.Element {
  const { params } = props

  const { t } = useTranslation()
  const { user } = useUser()
  const { isAsking, aiAnalytics, handleAiAnalytics } = useAi()

  const handleAsk = async () => await handleAiAnalytics(params)

  return (
    <section className={style.section}>
      <div className={style.section_head}>
        <h2 className={style.section_title}>{t('manage.analytics.ai')}</h2>
        <Button name={t('manage.analytics.aiAsk')} color="purple" size="s" disabled={!user.isAiConnected} loading={isAsking} onClick={handleAsk} />
      </div>
      {!user.isAiConnected && <p className={style.ai_hint}>{t('error.aiNotConnected')}</p>}
      {aiAnalytics !== '' && <p className={style.ai_text}>{aiAnalytics}</p>}
    </section>
  )
}
