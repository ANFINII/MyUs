import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteAnalyticsAiHistory, postAnalyticsAi, postAnalyticsAiHistory, postAnalyticsCompareAi, postAnalyticsMediaAi } from 'api/internal/analytics'
import { postBlogAiFix, postBlogAiFormat, postBlogAiProofread } from 'api/internal/media/ai'
import { postMessageAi } from 'api/internal/media/interaction/message'
import { deleteSettingCustomAi, putSettingCustomAi } from 'api/internal/user/setting'
import { AnalyticsAiHistoryIn, AnalyticsAiOut, AnalyticsCompareIn, AnalyticsIn } from 'api/schema/analytics'
import { BlogAiEditOut, BlogAiFixOut, BlogAiFormatOut } from 'api/schema/media'
import { MessageAiOut } from 'api/schema/media/interaction/message'
import { UserCustomOut } from 'api/schema/user/setting'
import { AiBlogFormatKind, AiProvider, AnalyticsAiTarget, Fetch, FetchError } from 'utils/constants/enum'
import { useLoading } from 'components/hooks/useLoading'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'

const AI_KEY_SUFFIX_LENGTH = 4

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
  userCustom?: UserCustomOut
  onChange?: (custom: Pick<UserCustomOut, 'aiProvider' | 'aiKeySuffix'>) => void
}

interface OutProps {
  isAiLoading: boolean
  isAsking: boolean
  isAiSaved: boolean
  aiKey: string
  aiProvider: AiProvider
  aiAnalytics?: AnalyticsAiOut
  aiBlogProvider?: AiProvider
  aiBlogEdits: BlogAiEditOut[]
  aiBlogFormat?: BlogAiFormatOut
  aiBlogFix?: BlogAiFixOut
  handleAiKey: (e: ChangeEvent<HTMLInputElement>) => void
  handleAiProvider: (e: ChangeEvent<HTMLSelectElement>) => void
  handleAiConnect: () => Promise<void>
  handleAiDisconnect: () => Promise<void>
  handleAiAsk: (chatUlid: string, question: string) => Promise<MessageAiOut | undefined>
  handleAiAnalytics: (target: AiAnalyticsTarget) => Promise<void>
  handleAiHistorySave: (target: AiAnalyticsTarget) => Promise<void>
  handleAiHistoryDelete: (target: AiAnalyticsTarget, ulid: string) => Promise<void>
  handleAiBlogProofread: (html: string) => Promise<void>
  handleAiBlogEditClear: () => void
  handleAiBlogEditRemove: (index: number) => void
  handleAiBlogFormat: (html: string, kinds: AiBlogFormatKind[], isTextKeep: boolean) => Promise<void>
  handleAiBlogFormatClear: () => void
  handleAiBlogFix: (html: string, instruction: string) => Promise<void>
  handleAiBlogFixClear: () => void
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
  const { loading: isAiLoading, handleLoading: handleAiLoading } = useLoading()
  const { loading: isAsking, handleLoading: handleAsking } = useLoading()
  const [isAiSaved, setIsAiSaved] = useState<boolean>(false)
  const [aiKey, setAiKey] = useState<string>('')
  const [aiProvider, setAiProvider] = useState<AiProvider>(userCustom?.aiProvider ?? AiProvider.Gemini)
  const [aiAnalytics, setAiAnalytics] = useState<AnalyticsAiOut>()
  const [aiBlogProvider, setAiBlogProvider] = useState<AiProvider>()
  const [aiBlogEdits, setAiBlogEdits] = useState<BlogAiEditOut[]>([])
  const [aiBlogFormat, setAiBlogFormat] = useState<BlogAiFormatOut>()
  const [aiBlogFix, setAiBlogFix] = useState<BlogAiFixOut>()

  const handleAiKey = (e: ChangeEvent<HTMLInputElement>) => setAiKey(e.target.value)
  const handleAiProvider = (e: ChangeEvent<HTMLSelectElement>) => setAiProvider(e.target.value as AiProvider)
  const handleAiBlogEditClear = () => setAiBlogEdits([])
  const handleAiBlogFormatClear = () => setAiBlogFormat(undefined)
  const handleAiBlogFixClear = () => setAiBlogFix(undefined)
  const handleAiBlogEditRemove = (index: number) => setAiBlogEdits((edits) => edits.filter((_, i) => i !== index))

  const handleAiConnect = async () => {
    handleAiLoading(true)
    const ret = await putSettingCustomAi({ provider: aiProvider, apiKey: aiKey })
    handleAiLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Put), true)
    onChange?.({ aiProvider, aiKeySuffix: aiKey.trim().slice(-AI_KEY_SUFFIX_LENGTH) })
    setAiKey('')
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })])
    handleToast(t('setting.custom.aiConnectDone'), false)
  }

  const handleAiDisconnect = async () => {
    handleAiLoading(true)
    const ret = await deleteSettingCustomAi()
    handleAiLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
    onChange?.({ aiProvider: undefined, aiKeySuffix: '' })
    await Promise.all([updateUser(), queryClient.invalidateQueries({ queryKey: queryKeys.settingCustom })])
    handleToast(t('setting.custom.aiDisconnectDone'), false)
  }

  const handleAiAsk = async (chatUlid: string, question: string): Promise<MessageAiOut | undefined> => {
    handleAsking(true)
    const ret = await postMessageAi({ chatUlid, question })
    handleAsking(false)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return undefined
    }
    return ret.value
  }

  const handleAiAnalytics = async (target: AiAnalyticsTarget) => {
    handleAsking(true)
    const ret = await postAiAnalytics(target)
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

  const handleAiBlogProofread = async (html: string) => {
    handleAsking(true)
    const ret = await postBlogAiProofread({ html })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogProvider(ret.value.provider)
    setAiBlogEdits(ret.value.edits)
    if (ret.value.edits.length === 0) handleToast(t('textEditor.ai.empty'), false)
  }

  const handleAiBlogFormat = async (html: string, kinds: AiBlogFormatKind[], isTextKeep: boolean) => {
    handleAsking(true)
    const ret = await postBlogAiFormat({ html, kinds, isTextKeep })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogFormat(ret.value)
  }

  const handleAiBlogFix = async (html: string, instruction: string) => {
    handleAsking(true)
    const ret = await postBlogAiFix({ html, instruction })
    handleAsking(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setAiBlogFix(ret.value)
  }

  return {
    isAiLoading,
    isAsking,
    isAiSaved,
    aiKey,
    aiProvider,
    aiAnalytics,
    aiBlogProvider,
    aiBlogEdits,
    aiBlogFormat,
    aiBlogFix,
    handleAiKey,
    handleAiProvider,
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
    handleAiBlogFix,
    handleAiBlogFixClear,
  }
}
