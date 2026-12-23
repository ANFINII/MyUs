import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { putSettingCustom } from 'api/internal/user/setting'
import { UserCustomIn, UserCustomOut } from 'api/schema/user/setting'
import { AiProvider, AudioBarColor, BarColor, FetchError, PlayerColor } from 'utils/constants/enum'
import { audioBarColorMap, barColorMap, playerColorMap } from 'utils/constants/map'
import { hasPlanFeature } from 'utils/functions/user'
import { useAi } from 'components/hooks/useAi'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import ColorSelect from 'components/parts/Input/ColorSelect'
import Toggle from 'components/parts/Input/Toggle'
import HStack from 'components/parts/Stack/Horizontal'
import Table from 'components/parts/Table'
import TableRow from 'components/parts/Table/Row'
import AiItem from './AiItem'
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
  const { aiKeys, aiLoadingProviders, handleAiKey, handleAiConnect, handleAiDisconnect } = useAi({ onChange: (custom) => setValues((prev) => ({ ...prev, ...custom })) })

  const barColorOptions = Object.values(BarColor).map((color) => ({ value: color, label: t(`setting.custom.barColors.${color}`), color: barColorMap[color] }))
  const audioBarColorOptions = Object.values(AudioBarColor).map((color) => ({ value: color, label: t(`setting.custom.audioBarColors.${color}`), color: audioBarColorMap[color] }))
  const playerColorOptions = Object.values(PlayerColor).map((color) => ({ value: color, label: t(`setting.custom.playerColors.${color}`), color: playerColorMap[color] }))
  const isAdHideable = hasPlanFeature(values.plan, 'hideGlobalAds')
  const isAiDisabled = values.plan === 'Free'

  const handleBack = () => router.push('/setting/custom')
  const handleAdShown = () => setValues((prev) => ({ ...prev, isAdShown: !prev.isAdShown }))
  const handleSearchTagShown = () => setValues((prev) => ({ ...prev, isSearchTagShown: !prev.isSearchTagShown }))
  const handleHistorySaved = () => setValues((prev) => ({ ...prev, isHistorySaved: !prev.isHistorySaved }))
  const handleBarColor = (barColor: BarColor) => setValues((prev) => ({ ...prev, barColor }))
  const handleAudioBarColor = (audioBarColor: AudioBarColor) => setValues((prev) => ({ ...prev, audioBarColor }))
  const handlePlayerColor = (playerColor: PlayerColor) => setValues((prev) => ({ ...prev, playerColor }))
  const handleAiProvider = (aiProvider: AiProvider) => setValues((prev) => ({ ...prev, aiProvider }))

  const handleSubmit = async () => {
    handleLoading(true)
    const request: UserCustomIn = { ...values, aiProvider: values.aiProvider }
    const ret = await putSettingCustom(request)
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
      <Button name={t('action.save')} color="green" size="s" loading={loading} onClick={handleSubmit} />
      <Button name={t('status.back')} color="blue" size="s" onClick={handleBack} />
    </HStack>
  )

  return (
    <Main title={t('setting.custom.title')} type="table" size="l" button={button}>
      <Table>
        <TableRow label={t('setting.custom.title')} isIndent>
          {t('setting.custom.description')}
        </TableRow>
        <TableRow label={t('setting.custom.advertise')} isIndent>
          <HStack gap="6">
            {isAdHideable ? <Toggle isActive={values.isAdShown} onClick={handleAdShown} /> : <Toggle isActive={values.isAdShown} disable />}
            <span>{t('setting.custom.advertiseDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow label={t('setting.custom.searchTag')} isIndent>
          <HStack gap="6">
            <Toggle isActive={values.isSearchTagShown} onClick={handleSearchTagShown} />
            <span>{t('setting.custom.searchTagDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow label={t('setting.custom.historyRecord')} isIndent>
          <HStack gap="6">
            <Toggle isActive={values.isHistorySaved} onClick={handleHistorySaved} />
            <span>{t('setting.custom.historyRecordDescription')}</span>
          </HStack>
        </TableRow>
        <TableRow label={t('setting.custom.barColor')} isIndent>
          <ColorSelect options={barColorOptions} value={values.barColor} className={style.color_select} onChange={handleBarColor} />
        </TableRow>
        <TableRow label={t('setting.custom.audioBarColor')} isIndent>
          <ColorSelect options={audioBarColorOptions} value={values.audioBarColor} className={style.color_select} onChange={handleAudioBarColor} />
        </TableRow>
        <TableRow label={t('setting.custom.playerColor')} isIndent>
          <ColorSelect options={playerColorOptions} value={values.playerColor} className={style.color_select} onChange={handlePlayerColor} />
        </TableRow>
        <TableRow label={t('setting.custom.ai')} isIndent>
          <div className={style.ai}>
            {Object.values(AiProvider).map((provider) => (
              <AiItem
                key={provider}
                provider={provider}
                ai={values.ais.find((ai) => ai.provider === provider)}
                value={aiKeys[provider]}
                isDefault={values.aiProvider === provider}
                isDisabled={isAiDisabled}
                isLoading={aiLoadingProviders.includes(provider)}
                onKey={(e) => handleAiKey(provider, e)}
                onConnect={() => handleAiConnect(provider)}
                onDisconnect={() => handleAiDisconnect(provider)}
                onDefault={() => handleAiProvider(provider)}
              />
            ))}
          </div>
        </TableRow>
      </Table>
    </Main>
  )
}
