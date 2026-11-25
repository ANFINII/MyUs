import { useState, useRef, useEffect, useCallback, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { globalAdvertisesQuery } from 'lib/query/options'
import { SubscribeIn } from 'types/internal/channel'
import { ChatDetailOut, Hashtag } from 'types/internal/media/output'
import { ChatMessage, ChatReply, MessageCreateIn, MessageUpdateIn } from 'types/internal/message'
import { LikeMediaIn } from 'types/internal/user'
import { postSubscribeChannel } from 'api/internal/channel'
import { postMessage, getReplies, putMessage, deleteMessage } from 'api/internal/message'
import { postLikeMedia } from 'api/internal/user'
import { FetchError, MediaType } from 'utils/constants/enum'
import { datetimeLocal } from 'utils/functions/datetime'
import { useChatWebSocket } from 'components/hooks/useChatWebSocket'
import { useDatetime } from 'components/hooks/useDatetime'
import { useLoading } from 'components/hooks/useLoading'
import { useNavResize } from 'components/hooks/useNavResize'
import { useRouter } from 'components/hooks/useRouter'
import { useThreadResize } from 'components/hooks/useThreadResize'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import MediaDetail from 'components/widgets/Media/Detail'
import SectionContent from 'components/widgets/Message/SectionContent'
import SectionHeader from 'components/widgets/Message/SectionHeader'
import SectionMain from 'components/widgets/Message/SectionMain'
import SectionNav from 'components/widgets/Message/SectionNav'
import SectionThread from 'components/widgets/Message/SectionThread'
import SubscribeDeleteModal from 'components/widgets/Modal/SubscribeDelete'
import Paywall from 'components/widgets/Paywall'
import style from './Detail.module.scss'

interface ChatDetailState {
  messages: ChatMessage[]
  replies: Record<string, ChatReply[]>
  message: string
  reply: string
  selectedUlid: string
  joined: number
  thread: number
  likeCount: number
  subscribeCount: number
  isLike: boolean
  isSubscribe: boolean
  hashtags: Hashtag[]
}

interface Props {
  data: ChatDetailOut
  threadUlid: string
}

export default function ChatDetail(props: Props): React.JSX.Element {
  const { data, threadUlid } = props
  const { detail, list, series } = data
  const { isPurchased, salePeriod, product } = detail

  const initFormState = {
    messages: detail.messages,
    replies: {},
    message: '',
    reply: '',
    selectedUlid: '',
    joined: detail.joined,
    thread: detail.thread,
    likeCount: detail.like,
    subscribeCount: detail.channel.count,
    isLike: detail.mediaUser.isLike,
    isSubscribe: detail.mediaUser.isSubscribe,
    hashtags: detail.hashtags,
  }

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { toast, handleToast } = useToast()
  const { formatNumericDate } = useDatetime()
  const { loading, handleLoading } = useLoading()
  const { navRef, handleNav, handleResize } = useNavResize()
  const { threadRef, resetThreadWidth, handleThreadResize } = useThreadResize()
  const messageAreaRef = useRef<HTMLDivElement>(null)
  const globalAdvertises = useQuery(globalAdvertisesQuery(false))
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isContent, setIsContent] = useState<boolean>(!!globalAdvertises.data?.isAdvertise && globalAdvertises.data.items.length > 0)
  const [isContentExpand, setIsContentExpand] = useState<boolean>(false)
  const [formState, setFormState] = useState<ChatDetailState>(initFormState)

  const { messages, replies, message, reply, selectedUlid, joined, thread, likeCount, subscribeCount, isLike, isSubscribe, hashtags } = formState
  const selectedMessage = messages.find((m) => m.ulid === selectedUlid) ?? null
  const isPeriod = !!detail.period && new Date(detail.period) < new Date()
  const isDisabled = isPeriod || !user.isActive
  const isOwner = user.isActive && user.ulid === detail.channel.ownerUlid
  const isLocked = !!product && !isOwner && !isPurchased
  const isSaleClosed = !!salePeriod && new Date(salePeriod).toISOString().slice(0, 10) < datetimeLocal(new Date()).slice(0, 10)
  const isFollowDisable = !user.isActive || user.ulid === detail.channel.ownerUlid
  const headerDetail = { ...detail, joined, thread, like: likeCount, hashtags, mediaUser: { ...detail.mediaUser, isLike, isSubscribe } }

  const scrollToBottom = useCallback(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight
    }
  }, [])

  useEffect(() => scrollToBottom(), [messages, scrollToBottom])

  const threadUlidRef = useRef<string>('')
  useEffect(() => {
    if (!threadUlid || threadUlidRef.current === threadUlid) return
    const target = messages.find((m) => m.ulid === threadUlid)
    if (!target) return

    threadUlidRef.current = threadUlid
    const fetchReplies = async () => {
      const ret = await getReplies(target.ulid)
      if (ret.isErr()) return
      const replyData = ret.value.map((r) => ({ ...r, replyCount: 0, parentUlid: target.ulid }))
      setFormState((prev) => ({
        ...prev,
        selectedUlid: target.ulid,
        replies: { ...prev.replies, [target.ulid]: replyData },
      }))
    }
    fetchReplies()
  }, [threadUlid, messages])

  const isNewAuthor = (prev: ChatDetailState, authorUlid: string): boolean => {
    const replies = Object.values(prev.replies).flat()
    return ![...prev.messages, ...replies].some((m) => m.author.ulid === authorUlid)
  }

  const handleWsCreateMessage = (newMessage: ChatMessage) => {
    setFormState((prev) => {
      if (prev.messages.some((m) => m.ulid === newMessage.ulid)) return prev
      const joined = isNewAuthor(prev, newMessage.author.ulid) ? prev.joined + 1 : prev.joined
      return { ...prev, messages: [...prev.messages, newMessage], joined, thread: prev.thread + 1 }
    })
  }

  const handleWsCreateReply = (newReply: ChatReply) => {
    setFormState((prev) => {
      const existing = prev.replies[newReply.parentUlid] ?? []
      if (existing.some((r) => r.ulid === newReply.ulid)) return prev
      const joined = isNewAuthor(prev, newReply.author.ulid) ? prev.joined + 1 : prev.joined
      return {
        ...prev,
        joined,
        messages: prev.messages.map((m) => (m.ulid === newReply.parentUlid ? { ...m, replyCount: m.replyCount + 1 } : m)),
        replies: {
          ...prev.replies,
          [newReply.parentUlid]: [...existing, newReply],
        },
      }
    })
  }

  const handleWsUpdateMessage = (ulid: string, text: string) => {
    setFormState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.ulid === ulid ? { ...m, text } : m)),
      replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.map((r) => (r.ulid === ulid ? { ...r, text } : r))])),
    }))
  }

  const handleWsDeleteMessage = (ulid: string) => {
    setFormState((prev) => {
      const parentUlid = Object.entries(prev.replies).find(([, list]) => list.some((r) => r.ulid === ulid))?.[0]
      const isMessage = prev.messages.some((m) => m.ulid === ulid)
      return {
        ...prev,
        thread: isMessage ? Math.max(0, prev.thread - 1) : prev.thread,
        messages: parentUlid
          ? prev.messages.map((m) => (m.ulid === parentUlid ? { ...m, replyCount: Math.max(0, m.replyCount - 1) } : m)).filter((m) => m.ulid !== ulid)
          : prev.messages.filter((m) => m.ulid !== ulid),
        replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.filter((r) => r.ulid !== ulid)])),
      }
    })
  }

  useChatWebSocket({
    ulid: isLocked ? undefined : String(router.query.ulid ?? ''),
    onCreateMessage: handleWsCreateMessage,
    onCreateReply: handleWsCreateReply,
    onUpdateMessage: handleWsUpdateMessage,
    onDeleteMessage: handleWsDeleteMessage,
    scrollToBottom,
  })

  const handleModal = () => setIsModal(!isModal)
  const handleContent = () => setIsContent(!isContent)
  const handleContentExpand = () => setIsContentExpand(!isContentExpand)
  const handleMessage = (value: string) => setFormState((prev) => ({ ...prev, message: value }))
  const handleReply = (value: string) => setFormState((prev) => ({ ...prev, reply: value }))
  const handleHashtags = (hashtags: Hashtag[]) => setFormState((prev) => ({ ...prev, hashtags }))

  const handleThread = async (message: ChatMessage | null = null) => {
    const chatUlid = String(router.query.ulid ?? '')
    if (message !== null && message.ulid !== selectedUlid) {
      const ret = await getReplies(message.ulid)
      if (ret.isOk()) {
        const replyData = ret.value.map((r) => ({ ...r, replyCount: 0, parentUlid: message.ulid }))
        setFormState((prev) => ({
          ...prev,
          selectedUlid: message.ulid,
          replies: { ...prev.replies, [message.ulid]: replyData },
        }))
        threadUlidRef.current = message.ulid
        router.replace(`/media/chat/${chatUlid}/thread/${message.ulid}`)
        return
      }
    }
    resetThreadWidth()
    threadUlidRef.current = ''
    setFormState((prev) => ({ ...prev, selectedUlid: message !== null && message.ulid !== prev.selectedUlid ? message.ulid : '' }))
    router.replace(`/media/chat/${chatUlid}`)
  }

  const handleEditMessage = async (ulid: string, text: string) => {
    const request: MessageUpdateIn = { text }
    const ret = await putMessage(ulid, request)
    if (ret.isErr()) return handleToast(FetchError.Put, true)
    handleWsUpdateMessage(ulid, text)
  }

  const handleDeleteMessage = async (ulid: string) => {
    const ret = await deleteMessage(ulid)
    if (ret.isErr()) return handleToast(FetchError.Delete, true)
  }

  const handleMessageSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || message.replace(/<[^>]*>/g, '').trim().length === 0) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: message, parentUlid: '' }
    const ret = await postMessage(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    setFormState((prev) => ({ ...prev, message: '' }))
  }

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || !selectedMessage || reply.replace(/<[^>]*>/g, '').trim().length === 0) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: reply, parentUlid: selectedMessage.ulid }
    const ret = await postMessage(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    setFormState((prev) => ({ ...prev, reply: '' }))
  }

  const handleLike = async () => {
    const ulid = String(router.query.ulid ?? '')
    const request: LikeMediaIn = { ulid, mediaType: MediaType.Chat }
    const ret = await postLikeMedia(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, ...data }))
  }

  const handleSubscribe = async () => {
    const request: SubscribeIn = { channelUlid: detail.channel.ulid, isSubscribe: !isSubscribe }
    const ret = await postSubscribeChannel(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    const data = ret.value
    setFormState((prev) => ({ ...prev, isSubscribe: data.isSubscribe, subscribeCount: data.count }))
    if (isSubscribe) handleModal()
    handleToast(isSubscribe ? t('subscribe.unsubscribedToast') : t('subscribe.subscribedToast'), false)
  }

  return (
    <Main metaTitle="Chat" toast={toast}>
      <MediaDetail publish={detail.publish}>
        <div className={style.chat_section}>
          <div className={style.body_row}>
            <SectionNav navRef={navRef} list={list} onNav={handleNav} onResize={handleResize} />
            <div className={style.main_area}>
              <div className={style.main_column}>
                <SectionHeader detail={headerDetail} onContent={handleContent} />
                <div className={style.main_body}>
                  {isLocked && product ? (
                    <div className={style.paywall_area}>
                      <Paywall
                        title={t('media.chat.paywallTitle')}
                        label={salePeriod && t('media.chat.salePeriod', { date: formatNumericDate(salePeriod) })}
                        notice={t('media.chat.paywallNotice')}
                        product={product}
                        isSaleClosed={isSaleClosed}
                        handleToast={handleToast}
                      />
                    </div>
                  ) : (
                    <SectionMain
                      messageAreaRef={messageAreaRef}
                      messages={messages}
                      message={message}
                      user={user}
                      isDisabled={isDisabled}
                      onThread={handleThread}
                      onChange={handleMessage}
                      onSubmit={handleMessageSubmit}
                      onEdit={handleEditMessage}
                      onDelete={handleDeleteMessage}
                    />
                  )}
                </div>
              </div>
              <SectionThread
                threadRef={threadRef}
                selectedMessage={selectedMessage}
                replies={selectedMessage ? (replies[selectedMessage.ulid] ?? []) : []}
                reply={reply}
                user={user}
                isDisabled={isDisabled}
                onClose={() => handleThread()}
                onResize={handleThreadResize}
                onChange={handleReply}
                onSubmit={handleReplySubmit}
                onEdit={handleEditMessage}
                onDelete={handleDeleteMessage}
              />
            </div>
            <SectionContent
              detail={headerDetail}
              user={user}
              series={series}
              subscribeCount={subscribeCount}
              isContent={isContent}
              isContentExpand={isContentExpand}
              isFollowDisable={isFollowDisable}
              isOwner={isOwner}
              onModal={handleModal}
              onLike={handleLike}
              onSubscribe={handleSubscribe}
              onContentExpand={handleContentExpand}
              onHashtags={handleHashtags}
              onToast={handleToast}
              onClose={handleContent}
            />
          </div>
        </div>
      </MediaDetail>
      <SubscribeDeleteModal open={isModal} onClose={handleModal} loading={false} onAction={handleSubscribe} channel={detail.channel} followerCount={subscribeCount} />
    </Main>
  )
}
