import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { postAnalyticsAi, postAnalyticsCompareAi, postAnalyticsMediaAi } from 'api/internal/analytics'
import { postMessageAi } from 'api/internal/media/interaction/message'
import { deleteSettingCustomAi, putSettingCustomAi } from 'api/internal/user/setting'
import { AnalyticsAiOut, AnalyticsCompareIn, AnalyticsIn } from 'api/schema/analytics'
import { MessageAiOut } from 'api/schema/media/interaction/message'
import { UserCustomOut } from 'api/schema/user/setting'
import { AiProvider, FetchError } from 'utils/constants/enum'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'

const AI_KEY_SUFFIX_LENGTH = 4

export type AiAnalyticsTarget = { type: 'all'; params: AnalyticsIn } | { type: 'media'; params: AnalyticsIn; ulid: string } | { type: 'compare'; params: AnalyticsCompareIn }

interface Props {
  userCustom?: UserCustomOut
  onChange?: (custom: Pick<UserCustomOut, 'aiProvider' | 'aiKeySuffix'>) => void
}

interface OutProps {
  aiProvider: AiProvider
  aiKey: string
  isAiLoading: boolean
  isAsking: boolean
  aiAnalytics?: AnalyticsAiOut
  handleAiProvider: (e: ChangeEvent<HTMLSelectElement>) => void
  handleAiKey: (e: ChangeEvent<HTMLInputElement>) => void
  handleAiConnect: () => Promise<void>
  handleAiDisconnect: () => Promise<void>
  handleAiAsk: (chatUlid: string, question: string) => Promise<MessageAiOut | undefined>
  handleAiAnalytics: (target: AiAnalyticsTarget) => Promise<void>
}

const postAiAnalytics = async (target: AiAnalyticsTarget) => {
  switch (target.type) {
    case 'all':
      return await postAnalyticsAi(target.params)
    case 'media':
      return await postAnalyticsMediaAi(target.params.mediaType ?? '', target.ulid, target.params.period)
    case 'compare':
      return await postAnalyticsCompareAi(target.params)
  }
}

export function useAi(props: Props = {}): OutProps {
  const { userCustom, onChange } = props

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { updateUser } = useUser()
  const { handleToast } = useToast()
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false)
  const [isAsking, setIsAsking] = useState<boolean>(false)
  const [aiProvider, setAiProvider] = useState<AiProvider>(userCustom?.aiProvider ?? AiProvider.Gemini)
  const [aiKey, setAiKey] = useState<string>('')
  const [aiAnalytics, setAiAnalytics] = useState<AnalyticsAiOut>()

  const handleAiProvider = (e: ChangeEvent<HTMLSelectElement>) => setAiProvider(e.target.value as AiProvider)
  const handleAiKey = (e: ChangeEvent<HTMLInputElement>) => setAiKey(e.target.value)

  const handleAiConnect = async () => {
    setIsAiLoading(true)
    const ret = await putSettingCustomAi({ provider: aiProvider, apiKey: aiKey })
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    onChange?.({ aiProvider, aiKeySuffix: aiKey.trim().slice(-AI_KEY_SUFFIX_LENGTH) })
    setAiKey('')
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })])
    handleToast(t('setting.custom.aiConnectDone'), false)
  }

  const handleAiDisconnect = async () => {
    setIsAiLoading(true)
    const ret = await deleteSettingCustomAi()
    setIsAiLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
    onChange?.({ aiProvider: undefined, aiKeySuffix: '' })
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })])
    handleToast(t('setting.custom.aiDisconnectDone'), false)
  }

  const handleAiAsk = async (chatUlid: string, question: string): Promise<MessageAiOut | undefined> => {
    setIsAsking(true)
    const ret = await postMessageAi({ chatUlid, question })
    setIsAsking(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return undefined
    }
    return ret.value
  }

  const handleAiAnalytics = async (target: AiAnalyticsTarget) => {
    setIsAsking(true)
    const ret = await postAiAnalytics(target)
    setIsAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiAnalytics(ret.value)
  }

  return { aiProvider, aiKey, isAiLoading, isAsking, aiAnalytics, handleAiProvider, handleAiKey, handleAiConnect, handleAiDisconnect, handleAiAsk, handleAiAnalytics }
}
