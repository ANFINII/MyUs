import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { paymentMembershipQuery } from 'lib/query/options'
import ToggleField from 'components/parts/Input/ToggleField'
import PlanHint from 'components/widgets/PlanHint'

interface Props {
  channelUlid: string
  isActive: boolean
  onClick: () => void
}

export default function LimitedToggle(props: Props): React.JSX.Element {
  const { channelUlid, isActive, onClick } = props

  const { t } = useTranslation()
  const membership = useQuery(paymentMembershipQuery(channelUlid))

  const isOpen = membership.data?.price !== undefined

  return (
    <>
      <ToggleField label={t('manage.form.limited')} isActive={isActive} disable={!isOpen} onClick={isOpen ? onClick : undefined} />
      {!isOpen && <PlanHint text={t('manage.form.limitedHint')} href={`/manage/channel/${channelUlid}`} linkText={t('manage.form.limitedChannel')} />}
    </>
  )
}
