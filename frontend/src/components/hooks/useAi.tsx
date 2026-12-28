import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteAnalyticsAiHistory, postAnalyticsAi, postAnalyticsAiHistory, postAnalyticsCompareAi, postAnalyticsMediaAi } from 'api/internal/analytics'
import { postBlogAiDesign, postBlogAiFix, postBlogAiFormat, postBlogAiProofread, postBlogAiWrite } from 'api/internal/media/ai'
import { postMessageAi } from 'api/internal/media/interaction/message'
import { deleteSettingCustomAi, getSettingCustom, putSettingCustomAi } from 'api/internal/user/setting'
import { AnalyticsAiHistoryIn, AnalyticsAiOut, AnalyticsCompareIn, AnalyticsIn } from 'api/schema/analytics'
import { BlogAiDesignOut, BlogAiEditOut, BlogAiFixOut, BlogAiFormatOut, BlogAiWriteOut } from 'api/schema/media'
import { MessageAiOut } from 'api/schema/media/interaction/message'
import { UserCustomOut } from 'api/schema/user/setting'
import { AiBlogDesignKind, AiBlogDesignMood, AiBlogFormatKind, AiProvider, AnalyticsAiTarget, Fetch, FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'

export type AiAnalyticsTarget = { type: 'all'; params: AnalyticsIn } | { type: 'media'; params: AnalyticsIn; ulid: string } | { type: 'compare'; params: AnalyticsCompareIn }

export const aiHistoryParams = (target: AiAnalyticsTarget): AnalyticsAiHistoryIn => {
  switch (target.type) {
    case 'all':
      return { target: AnalyticsAiTarget.All, mediaUlid: '' }
    case 'media':
      return { target: AnalyticsAiTarget.Media, mediaUlid: target.ulid }
    case 'compare':
      return { target: AnalyticsAiTarget.Compare, mediaUlid: '' }
  }
}

interface Props {
  provider?: AiProvider
  onChange?: (custom: Pick<UserCustomOut, 'aiProvider' | 'ais'>) => void
}

interface OutProps {
  aiLoadingProviders: AiProvider[]
  isAsking: boolean
  isAiSaved: boolean
  aiKeys: Record<AiProvider, string>
  aiProvider?: AiProvider
  aiProviders: AiProvider[]
  aiAnalytics?: AnalyticsAiOut
  aiBlogProvider?: AiProvider
  aiBlogEdits: BlogAiEditOut[]
  aiBlogFormat?: BlogAiFormatOut
  aiBlogDesign?: BlogAiDesignOut
  aiBlogFix?: BlogAiFixOut
  handleAiProvider: (provider: AiProvider) => void
  handleAiKey: (provider: AiProvider, e: ChangeEvent<HTMLInputElement>) => void
  handleAiConnect: (provider: AiProvider) => Promise<void>
  handleAiDisconnect: (provider: AiProvider) => Promise<void>
  handleAiAsk: (chatUlid: string, question: string, messageUlids: string[]) => Promise<MessageAiOut | undefined>
  handleAiAnalytics: (target: AiAnalyticsTarget) => Promise<void>
  handleAiHistorySave: (target: AiAnalyticsTarget) => Promise<void>
  handleAiHistoryDelete: (target: AiAnalyticsTarget, ulid: string) => Promise<void>
  handleAiBlogProofread: (html: string, instruction: string) => Promise<void>
  handleAiBlogEditClear: () => void
  handleAiBlogEditRemove: (index: number) => void
  handleAiBlogFormat: (html: string, kinds: AiBlogFormatKind[], isTextKeep: boolean, instruction: string) => Promise<void>
  handleAiBlogFormatClear: () => void
  handleAiBlogDesign: (html: string, color: string, mood: AiBlogDesignMood, kinds: AiBlogDesignKind[], instruction: string) => Promise<void>
  handleAiBlogDesignClear: () => void
  handleAiBlogFix: (html: string, instruction: string) => Promise<void>
  handleAiBlogFixClear: () => void
  handleAiBlogWrite: (html: string, context: string, instruction: string) => Promise<BlogAiWriteOut | undefined>
}

const postAiAnalytics = async (target: AiAnalyticsTarget, provider?: AiProvider) => {
  switch (target.type) {
    case 'all':
      return await postAnalyticsAi({ ...target.params, provider })
    case 'media':
      return await postAnalyticsMediaAi(target.params.mediaType ?? '', target.ulid, target.params.period, provider)
    case 'compare':
      return await postAnalyticsCompareAi({ ...target.params, provider })
  }
}

export function useAi(props: Props = {}): OutProps {
  const { provider, onChange } = props

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { user, updateUser } = useUser()
  const { handleToast } = useToast()
  const { loading: isAsking, handleLoading: handleAsking } = useLoading()
  const [isAiSaved, setIsAiSaved] = useState<boolean>(false)
  const [selectedProvider, setSelectedProvider] = useState<AiProvider>()
  const [aiLoadingProviders, setAiLoadingProviders] = useState<AiProvider[]>([])
  const [aiKeys, setAiKeys] = useState<Record<AiProvider, string>>({ [AiProvider.Gemini]: '', [AiProvider.OpenAI]: '', [AiProvider.Claude]: '' })
  const [aiAnalytics, setAiAnalytics] = useState<AnalyticsAiOut>()
  const [aiBlogProvider, setAiBlogProvider] = useState<AiProvider>()
  const [aiBlogEdits, setAiBlogEdits] = useState<BlogAiEditOut[]>([])
  const [aiBlogFormat, setAiBlogFormat] = useState<BlogAiFormatOut>()
  const [aiBlogDesign, setAiBlogDesign] = useState<BlogAiDesignOut>()
  const [aiBlogFix, setAiBlogFix] = useState<BlogAiFixOut>()

  const aiProvider = provider ?? selectedProvider ?? user.aiProvider
  const aiProviders = user.aiProviders

  const handleAiProvider = (provider: AiProvider) => setSelectedProvider(provider)
  const handleAiKey = (provider: AiProvider, e: ChangeEvent<HTMLInputElement>) => setAiKeys((keys) => ({ ...keys, [provider]: e.target.value }))
  const handleAiBlogEditClear = () => setAiBlogEdits([])
  const handleAiBlogFormatClear = () => setAiBlogFormat(undefined)
  const handleAiBlogDesignClear = () => setAiBlogDesign(undefined)
  const handleAiBlogFixClear = () => setAiBlogFix(undefined)
  const handleAiBlogEditRemove = (index: number) => setAiBlogEdits((edits) => edits.filter((_, i) => i !== index))

  const handleAiCustom = async () => {
    const ret = await getSettingCustom()
    if (ret.isOk()) onChange?.({ aiProvider: ret.value.aiProvider, ais: ret.value.ais })
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })])
  }

  const handleAiLoading = (provider: AiProvider, isLoading: boolean) => {
    setAiLoadingProviders((providers) => (isLoading ? [...providers, provider] : providers.filter((p) => p !== provider)))
  }

  const handleAiConnect = async (provider: AiProvider) => {
    handleAiLoading(provider, true)
    const ret = await putSettingCustomAi({ provider, apiKey: aiKeys[provider] })
    handleAiLoading(provider, false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    setAiKeys((keys) => ({ ...keys, [provider]: '' }))
    await handleAiCustom()
    handleToast(t('setting.custom.aiConnectDone'), false)
  }

  const handleAiDisconnect = async (provider: AiProvider) => {
    handleAiLoading(provider, true)
    const ret = await deleteSettingCustomAi({ provider })
    handleAiLoading(provider, false)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
    await handleAiCustom()
    handleToast(t('setting.custom.aiDisconnectDone'), false)
  }

  const handleAiAsk = async (chatUlid: string, question: string, messageUlids: string[]): Promise<MessageAiOut | undefined> => {
    handleAsking(true)
    const ret = await postMessageAi({ chatUlid, question, messageUlids, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return undefined
    }
    return ret.value
  }

  const handleAiAnalytics = async (target: AiAnalyticsTarget) => {
    handleAsking(true)
    const ret = await postAiAnalytics(target, aiProvider)
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiAnalytics(ret.value)
    setIsAiSaved(false)
  }

  const handleAiHistorySave = async (target: AiAnalyticsTarget) => {
    if (!aiAnalytics) return
    const params = aiHistoryParams(target)
    const ret = await postAnalyticsAiHistory({ ...params, provider: aiAnalytics.provider, model: aiAnalytics.model, text: aiAnalytics.text })
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setIsAiSaved(true)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAnalyticsAiHistory(params) })
    handleToast(Fetch.Save, false)
  }

  const handleAiHistoryDelete = async (target: AiAnalyticsTarget, ulid: string) => {
    const ret = await deleteAnalyticsAiHistory(ulid)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Delete), true)
    await queryClient.invalidateQueries({ queryKey: queryKeys.manageAnalyticsAiHistory(aiHistoryParams(target)) })
    handleToast(Fetch.Delete, false)
  }

  const handleAiBlogProofread = async (html: string, instruction: string) => {
    handleAsking(true)
    const ret = await postBlogAiProofread({ html, instruction, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogProvider(ret.value.provider)
    setAiBlogEdits(ret.value.edits)
    if (ret.value.edits.length === 0) handleToast(t('textEditor.ai.empty'), false)
  }

  const handleAiBlogFormat = async (html: string, kinds: AiBlogFormatKind[], isTextKeep: boolean, instruction: string) => {
    handleAsking(true)
    const ret = await postBlogAiFormat({ html, kinds, isTextKeep, instruction, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogFormat(ret.value)
  }

  const handleAiBlogDesign = async (html: string, color: string, mood: AiBlogDesignMood, kinds: AiBlogDesignKind[], instruction: string) => {
    handleAsking(true)
    const ret = await postBlogAiDesign({ html, color, mood, kinds, instruction, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogDesign(ret.value)
  }

  const handleAiBlogFix = async (html: string, instruction: string) => {
    handleAsking(true)
    const ret = await postBlogAiFix({ html, instruction, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogFix(ret.value)
  }

  const handleAiBlogWrite = async (html: string, context: string, instruction: string): Promise<BlogAiWriteOut | undefined> => {
    handleAsking(true)
    const ret = await postBlogAiWrite({ html, context, instruction, provider: aiProvider })
    handleAsking(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return undefined
    }
    return ret.value
  }

  return {
    aiLoadingProviders,
    isAsking,
    isAiSaved,
    aiKeys,
    aiProvider,
    aiProviders,
    aiAnalytics,
    aiBlogProvider,
    aiBlogEdits,
    aiBlogFormat,
    aiBlogDesign,
    aiBlogFix,
    handleAiProvider,
    handleAiKey,
    handleAiConnect,
    handleAiDisconnect,
    handleAiAsk,
    handleAiAnalytics,
    handleAiHistorySave,
    handleAiHistoryDelete,
    handleAiBlogProofread,
    handleAiBlogEditClear,
    handleAiBlogEditRemove,
    handleAiBlogFormat,
    handleAiBlogFormatClear,
    handleAiBlogDesign,
    handleAiBlogDesignClear,
    handleAiBlogFix,
    handleAiBlogFixClear,
    handleAiBlogWrite,
  }
}
