import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { putSettingCustom } from 'api/internal/setting'
import { UserCustomOut } from 'api/schema/setting'
import { AiProvider, BarColor, FetchError, PlayerColor } from 'utils/constants/enum'
import { barColorMap, playerColorMap } from 'utils/constants/map'
import { hasPlanFeature } from 'utils/functions/user'
import { useAi } from 'components/hooks/useAi'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import Input from 'components/parts/Input'
import ColorSelect from 'components/parts/Input/ColorSelect'
import SelectBox from 'components/parts/Input/SelectBox'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import style from '../../Setting.module.scss'

interface Props {
  userCustom: UserCustomOut
}

export default function SettingCustomEdit(props: Props): React.JSX.Element {
  const { userCustom } = props

  const router = useRouter()
  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [values, setValues] = useState<UserCustomOut>(userCustom)
  const { aiProvider, aiKey, isAiLoading, handleAiProvider, handleAiKey, handleAiConnect, handleAiDisconnect } = useAi({ userCustom, onChange: (custom) => setValues((prev) => ({ ...prev, ...custom })) })

  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))
  const aiProviderOptions = Object.values(AiProvider).map((provider) => ({ value: provider, label: provider }))
  const isAdHideable = hasPlanFeature(values.plan, 'hideGlobalAds')
  const isAiDisabled = values.plan === 'Free'

  const handleBack = () => router.push('/setting/custom')
  const handleAdShown = () => setValues((prev) => ({ ...prev, isAdShown: !prev.isAdShown }))
  const handleHistoryRecorded = () => setValues((prev) => ({ ...prev, isHistoryRecorded: !prev.isHistoryRecorded }))
  const handleBarColor = (barColor: BarColor) => setValues((prev) => ({ ...prev, barColor }))
  const handlePlayerColor = (playerColor: PlayerColor) => setValues((prev) => ({ ...prev, playerColor }))

  const handleSubmit = async () => {
    handleLoading(true)
    const ret = await putSettingCustom(values)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Put, true)
      return
    }
    await updateUser()
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleLoading(false)
    handleBack()
  }

  const button = (
    <HStack gap="4">
      <Button color="green" size="s" name={t('action.save')} loading={loading} onClick={handleSubmit} />
      <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow isIndent label={t('setting.custom.title')}>
          {t('setting.custom.description')}
        </TableRow>
        <TableRow isIndent label={t('setting.custom.advertise')}>
          <HStack gap="6">
            {isAdHideable ? <Toggle isActive={values.isAdShown} onClick={handleAdShown} /> : <Toggle isActive={values.isAdShown} disable />}
            <span>{t('setting.custom.advertiseDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.historyRecord')}>
          <HStack gap="6">
            <Toggle isActive={values.isHistoryRecorded} onClick={handleHistoryRecorded} />
            <span>{t('setting.custom.historyRecordDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow isIndent label={t('setting.custom.barColor')}>
          <ColorSelect options={barColorOptions} value={values.barColor} className={style.color_select} onChange={handleBarColor} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.playerColor')}>
          <ColorSelect options={playerColorOptions} value={values.playerColor} className={style.color_select} onChange={handlePlayerColor} />
        </TableRow>
        <TableRow isIndent label={t('setting.custom.ai')}>
          <div className={style.ai}>
            <HStack gap="4">
              <span>{values.aiProvider ? t('setting.custom.aiConnected', { provider: values.aiProvider, suffix: values.aiKeySuffix }) : t('setting.custom.aiNotConnected')}</span>
              {values.aiProvider && <Button color="white" size="s" name={t('setting.custom.aiDisconnect')} loading={isAiLoading} onClick={handleAiDisconnect} />}
            </HStack>
            <HStack gap="4">
              <SelectBox value={aiProvider} options={aiProviderOptions} disabled={isAiDisabled} className={style.ai_provider} onChange={handleAiProvider} />
              <Input type="password" value={aiKey} placeholder={t('setting.custom.aiKey')} disabled={isAiDisabled} className={style.ai_key} onChange={handleAiKey} />
              <Button color="blue" size="s" name={t('setting.custom.aiConnect')} loading={isAiLoading} disabled={isAiDisabled || aiKey.trim() === ''} onClick={handleAiConnect} />
            </HStack>
          </div>
        </TableRow>
      </Table>
    </Main>
  )
}
