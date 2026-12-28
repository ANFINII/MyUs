import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { putSettingCustom } from 'api/internal/user/setting'
import { UserCustomIn, UserCustomOut } from 'api/schema/user/setting'
import { AiProvider, FetchError } from 'utils/constants/enum'
import { useAi } from 'components/hooks/useAi'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import HStack from 'components/parts/Stack/Horizontal'
import TextLink from 'components/widgets/TextLink'
import AiItem from './AiItem'
import SettingCustomTable from '../Table'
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

  const isAiDisabled = values.plan === 'Free'

  const handleBack = () => router.push('/setting/custom')
  const handleChange = (next: Partial<UserCustomOut>) => setValues((prev) => ({ ...prev, ...next }))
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
      <SettingCustomTable values={values} onChange={handleChange}>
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
          <TextLink href="/menu/guide/ai-connect" isNewTab>
            {t('setting.custom.aiGuide')}
          </TextLink>
        </div>
      </SettingCustomTable>
    </Main>
  )
}
