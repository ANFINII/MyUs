import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { UserCustomOut } from 'types/internal/user'
import { deleteSettingCustomAi, putSettingCustom, putSettingCustomAi } from 'api/internal/setting'
import { AiProvider, BarColor, FetchError, PlayerColor } from 'utils/constants/enum'
import { barColorMap, playerColorMap } from 'utils/constants/map'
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
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false)
  const [aiProvider, setAiProvider] = useState<AiProvider>(userCustom.aiProvider ?? AiProvider.Gemini)
  const [aiKey, setAiKey] = useState<string>('')
  const [values, setValues] = useState<UserCustomOut>(userCustom)

  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))
  const aiProviderOptions = Object.values(AiProvider).map((provider) => ({ value: provider, label: provider }))
  const isAiDisabled = values.plan === 'Free'

  const handleBack = () => router.push('/setting/custom')
  const handleAdShown = () => setValues((prev) => ({ ...prev, isAdShown: !prev.isAdShown }))
  const handleBarColor = (barColor: BarColor) => setValues((prev) => ({ ...prev, barColor }))
  const handlePlayerColor = (playerColor: PlayerColor) => setValues((prev) => ({ ...prev, playerColor }))
  const handleAiProvider = (e: ChangeEvent<HTMLSelectElement>) => setAiProvider(e.target.value as AiProvider)
  const handleAiKey = (e: ChangeEvent<HTMLInputElement>) => setAiKey(e.target.value)

  const handleAiConnect = async () => {
    setIsAiLoading(true)
    const ret = await putSettingCustomAi({ provider: aiProvider, apiKey: aiKey })
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    setValues((prev) => ({ ...prev, aiProvider, aiKeySuffix: aiKey.trim().slice(-4) }))
    setAiKey('')
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleToast(t('setting.custom.aiConnectDone'), false)
  }

  const handleAiDisconnect = async () => {
    setIsAiLoading(true)
    const ret = await deleteSettingCustomAi()
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
    setValues((prev) => ({ ...prev, aiProvider: undefined, aiKeySuffix: '' }))
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleToast(t('setting.custom.aiDisconnectDone'), false)
  }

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
          {values.plan === 'Free' ? <Toggle isActive={values.isAdShown} disable /> : <Toggle isActive={values.isAdShown} onClick={handleAdShown} />}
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
