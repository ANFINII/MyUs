import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postPaymentAdShareChannel } from 'api/internal/payment'
import { PaymentAdvertiseShareChannelOut, PaymentSellerOut } from 'api/schema/payment'
import { FetchError } from 'utils/constants/enum'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import InputAction from 'components/parts/Input/Action'
import PlanHint from 'components/widgets/PlanHint'

interface Props {
  channelUlid: string
  shareChannel: PaymentAdvertiseShareChannelOut
  seller: PaymentSellerOut
}

export default function AdShareInput(props: Props): React.JSX.Element {
  const { channelUlid, shareChannel, seller } = props
  const { subscriberCount, viewCount, canEnable, isStopped, startedAt } = shareChannel

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatNumericDate } = useDatetime()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()

  const isSellerHint = canEnable && !seller.isEnabled

  const handleEnable = async () => {
    handleLoading(true)
    const ret = await postPaymentAdShareChannel({ channelUlid })
    handleLoading(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    await queryClient.invalidateQueries({ queryKey: queryKeys.paymentAdShareChannel(channelUlid) })
    handleToast(t('setting.mypage.adShareSaved'), false)
  }

  const hint = () => {
    if (isStopped) return t('error.adShareStopped')
    if (!canEnable) return t('setting.mypage.adShareConditionHint', { subscriber: subscriberCount.toLocaleString(), view: viewCount.toLocaleString() })
    if (!seller.canRegister) return t('error.sellerCountryUnavailable')
    if (!seller.isEnabled) return t('setting.mypage.adShareSellerHint')
    return t('setting.mypage.adShareHint')
  }

  return (
    <>
      <InputAction
        label={t('setting.mypage.adShare')}
        value={startedAt ? t('setting.mypage.adShareEnabled', { date: formatNumericDate(startedAt) }) : t('setting.mypage.adShareDisabled')}
        action={startedAt ? undefined : t('setting.mypage.adShareEnable')}
        color="blue"
        disable={!canEnable || !seller.isEnabled}
        loading={loading}
        onClick={handleEnable}
      />
      {!startedAt && (
        <PlanHint
          text={hint()}
          href={isSellerHint ? '/setting/mypage' : '/menu/userpolicy'}
          linkText={isSellerHint ? t('manage.form.limitedSetting') : t('menu.userpolicy.title')}
        />
      )}
    </>
  )
}
