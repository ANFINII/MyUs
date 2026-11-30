import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { paymentMembershipQuery } from 'lib/query/options'
import ToggleCard from 'components/parts/Input/ToggleCard'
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
      <ToggleCard label={t('manage.form.limited')} isActive={isActive} disable={!isOpen} onClick={isOpen ? onClick : undefined} />
      {!isOpen && <PlanHint text={t('manage.form.limitedHint')} href="/setting/mypage" linkText={t('manage.form.limitedSetting')} />}
    </>
  )
}
