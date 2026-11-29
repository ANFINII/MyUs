import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { UserCustomOut } from 'types/internal/user'
import { deleteSettingCustomAi, putSettingCustomAi } from 'api/internal/setting'
import { AiProvider, FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'

const AI_KEY_SUFFIX_LENGTH = 4

interface Props {
  userCustom: UserCustomOut
  onChange: (custom: Pick<UserCustomOut, 'aiProvider' | 'aiKeySuffix'>) => void
}

interface OutProps {
  aiProvider: AiProvider
  aiKey: string
  isAiLoading: boolean
  handleAiProvider: (e: ChangeEvent<HTMLSelectElement>) => void
  handleAiKey: (e: ChangeEvent<HTMLInputElement>) => void
  handleAiConnect: () => Promise<void>
  handleAiDisconnect: () => Promise<void>
}

export function useAi(props: Props): OutProps {
  const { userCustom, onChange } = props

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false)
  const [aiProvider, setAiProvider] = useState<AiProvider>(userCustom.aiProvider ?? AiProvider.Gemini)
  const [aiKey, setAiKey] = useState<string>('')

  const handleAiProvider = (e: ChangeEvent<HTMLSelectElement>) => setAiProvider(e.target.value as AiProvider)
  const handleAiKey = (e: ChangeEvent<HTMLInputElement>) => setAiKey(e.target.value)

  const handleAiConnect = async () => {
    setIsAiLoading(true)
    const ret = await putSettingCustomAi({ provider: aiProvider, apiKey: aiKey })
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    onChange({ aiProvider, aiKeySuffix: aiKey.trim().slice(-AI_KEY_SUFFIX_LENGTH) })
    setAiKey('')
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleToast(t('setting.custom.aiConnectDone'), false)
  }

  const handleAiDisconnect = async () => {
    setIsAiLoading(true)
    const ret = await deleteSettingCustomAi()
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
    onChange({ aiProvider: undefined, aiKeySuffix: '' })
    await queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })
    handleToast(t('setting.custom.aiDisconnectDone'), false)
  }

  return { aiProvider, aiKey, isAiLoading, handleAiProvider, handleAiKey, handleAiConnect, handleAiDisconnect }
}
