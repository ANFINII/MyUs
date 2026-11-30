import { useState, useRef, useEffect, useCallback, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { globalAdsQuery } from 'lib/query/options'
import { SubscribeOut } from 'types/internal/channel'
import { Hashtag } from 'types/internal/hashtag'
import { ChatDetails } from 'types/internal/media/output'
import { MentionUser, Message, MessageReply, MessageCreateIn, MessageUpdateIn, MessageReaction, MessageReactionIn, MessagePoll, MessagePollCreateIn } from 'types/internal/message'
import { LikeMediaIn } from 'types/internal/user'
import { postMessage, getReplies, putMessage, deleteMessage, postMessageReaction, postMessagePollVote, postMessagePollClose } from 'api/internal/message'
import { postLikeMedia } from 'api/internal/user'
import { ChatSound, FetchError, MediaType, ReactionEmoji } from 'utils/constants/enum'
import { dateLocal } from 'utils/functions/datetime'
import { aiBlockHtml, getChatSound, hasSelfMention, messageElementId, normalizeAiBlocks, playChatSound, saveChatSound, textHtml } from 'utils/functions/media/chat'
import { useAi } from 'components/hooks/useAi'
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
import Paywall from 'components/widgets/Paywall'
import PaywallMembership from 'components/widgets/Paywall/Membership'
import style from './Detail.module.scss'

interface ChatDetailState {
  messages: Message[]
  replies: Record<string, MessageReply[]>
  message: string
  reply: string
  selectedUlid: string
  likeCount: number
  joinedCount: number
  threadCount: number
  subscriberCount: number
  isLike: boolean
  isSubscribe: boolean
  hashtags: Hashtag[]
}

interface Props {
  data: ChatDetails
  threadUlid: string
  focusUlid: string
}

export default function ChatDetail(props: Props): React.JSX.Element {
  const { data, threadUlid, focusUlid } = props
  const { detail, list, series } = data
  const { saleEndsOn, isPurchased, product } = detail

  const initFormState: ChatDetailState = {
    messages: detail.messages,
    replies: {},
    message: '',
    reply: '',
    selectedUlid: '',
    likeCount: detail.likeCount,
    joinedCount: detail.joinedCount,
    threadCount: detail.threadCount,
    subscriberCount: detail.channel.subscriberCount,
    isLike: detail.mediaUser.isLike,
    isSubscribe: detail.mediaUser.isSubscribe,
    hashtags: detail.hashtags,
  }

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { formatNumericDate } = useDatetime()
  const { navRef, handleNav, handleResize } = useNavResize()
  const { threadRef, handleThreadResize } = useThreadResize()
  const { isAsking, handleAiAsk: askAi } = useAi()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const messageAreaRef = useRef<HTMLDivElement>(null)
  const globalAds = useQuery(globalAdsQuery(false))
  const [isContent, setIsContent] = useState<boolean>(!!globalAds.data?.isAdvertise && globalAds.data.items.length > 0)
  const [isContentExpand, setIsContentExpand] = useState<boolean>(false)
  const [isDrawer, setIsDrawer] = useState<boolean>(false)
  const [sound, setSound] = useState<ChatSound>(getChatSound)
  const [formState, setFormState] = useState<ChatDetailState>(initFormState)

  const { messages, replies, message, reply, selectedUlid, likeCount, joinedCount, threadCount, subscriberCount, isLike, isSubscribe, hashtags } = formState

  const scrollToBottom = useCallback(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight
    }
  }, [])

  useEffect(() => scrollToBottom(), [messages, scrollToBottom])

  const focusUlidRef = useRef<string>('')
  useEffect(() => {
    if (!focusUlid || focusUlidRef.current === focusUlid) return
    const element = document.getElementById(messageElementId(focusUlid))
    if (!element) return
    focusUlidRef.current = focusUlid
    element.scrollIntoView({ block: 'center' })
  }, [focusUlid, messages, replies])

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

  const selectedMessage = messages.find((m) => m.ulid === selectedUlid) ?? null
  const isPeriod = !!detail.endsOn && dateLocal(detail.endsOn) <= dateLocal()
  const isDisabled = isPeriod || !user.isActive
  const isOwner = user.isActive && user.ulid === detail.channel.owner.ulid
  const isMemberLocked = detail.isLimited && !detail.mediaUser.isMember
  const isLocked = isMemberLocked || (!!product && !isOwner && !isPurchased)
  const isSaleClosed = !!saleEndsOn && dateLocal(saleEndsOn) < dateLocal()
  const isSubscribeDisabled = !user.isActive || user.ulid === detail.channel.owner.ulid
  const headerDetail = { ...detail, likeCount, joinedCount, threadCount, hashtags, mediaUser: { ...detail.mediaUser, isLike, isSubscribe } }
  const owner: MentionUser = { ...detail.channel.owner, isOwner: true }
  const authors = [...messages, ...Object.values(replies).flat()].map((m): MentionUser => ({ ulid: m.author.ulid, nickname: m.author.nickname, avatar: m.author.avatar, isOwner: m.author.ulid === owner.ulid }))
  const mentionUsers = [...new Map([owner, ...authors].map((u) => [u.ulid, u])).values()].filter((u) => u.ulid !== user.ulid)

  const isNewAuthor = (prev: ChatDetailState, authorUlid: string): boolean => {
    const replies = Object.values(prev.replies).flat()
    return ![...prev.messages, ...replies].some((m) => m.author.ulid === authorUlid)
  }

  const toggleReaction = <T extends Message>(message: T, userUlid: string, reaction: MessageReaction): T => {
    const emojis = Object.values(ReactionEmoji)
    const current = message.reactions.find((r) => r.emoji === reaction.emoji)
    const next = { ...reaction, isReacted: userUlid === user.ulid ? reaction.isReacted : (current?.isReacted ?? false) }
    const reactions = [...message.reactions.filter((r) => r.emoji !== reaction.emoji), next]
      .filter((r) => r.reactionCount > 0)
      .sort((a, b) => emojis.indexOf(a.emoji) - emojis.indexOf(b.emoji))
    return { ...message, reactions }
  }

  const isSoundPlay = (authorUlid: string, text: string): boolean => {
    if (authorUlid === user.ulid) return false
    if (sound === ChatSound.Mention) return hasSelfMention(text, user.ulid)
    return sound === ChatSound.All
  }

  const handleWsCreateMessage = (message: Message) => {
    if (isSoundPlay(message.author.ulid, message.text)) playChatSound()
    setFormState((prev) => {
      if (prev.messages.some((m) => m.ulid === message.ulid)) return prev
      const joinedCount = isNewAuthor(prev, message.author.ulid) ? prev.joinedCount + 1 : prev.joinedCount
      return { ...prev, messages: [...prev.messages, message], joinedCount, threadCount: prev.threadCount + 1 }
    })
  }

  const handleWsCreateReply = (reply: MessageReply) => {
    if (isSoundPlay(reply.author.ulid, reply.text)) playChatSound()
    setFormState((prev) => {
      const existing = prev.replies[reply.parentUlid] ?? []
      if (existing.some((r) => r.ulid === reply.ulid)) return prev
      const joinedCount = isNewAuthor(prev, reply.author.ulid) ? prev.joinedCount + 1 : prev.joinedCount
      return {
        ...prev,
        joinedCount,
        messages: prev.messages.map((m) =>
          m.ulid === reply.parentUlid
            ? { ...m, replyCount: m.replyCount + 1, replyAuthors: [reply.author, ...m.replyAuthors.filter((a) => a.ulid !== reply.author.ulid)] }
            : m,
        ),
        replies: {
          ...prev.replies,
          [reply.parentUlid]: [...existing, reply],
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
        threadCount: isMessage ? Math.max(0, prev.threadCount - 1) : prev.threadCount,
        messages: parentUlid
          ? prev.messages.map((m) => (m.ulid === parentUlid ? { ...m, replyCount: Math.max(0, m.replyCount - 1) } : m)).filter((m) => m.ulid !== ulid)
          : prev.messages.filter((m) => m.ulid !== ulid),
        replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.filter((r) => r.ulid !== ulid)])),
      }
    })
  }

  const handleWsToggleReaction = (ulid: string, userUlid: string, reaction: MessageReaction) => {
    setFormState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.ulid === ulid ? toggleReaction(m, userUlid, reaction) : m)),
      replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.map((r) => (r.ulid === ulid ? toggleReaction(r, userUlid, reaction) : r))])),
    }))
  }

  const handleWsUpdatePoll = (ulid: string, userUlid: string, votedOptionUlids: string[], poll: MessagePoll) => {
    const updatePoll = <T extends Message>(m: T): T => {
      if (m.ulid !== ulid || !m.poll) return m
      const prevOptions = m.poll.options
      const options = poll.options.map((o) => ({ ...o, isVoted: userUlid === user.ulid ? votedOptionUlids.includes(o.ulid) : !!prevOptions.find((p) => p.ulid === o.ulid)?.isVoted }))
      return { ...m, poll: { ...poll, options } }
    }
    setFormState((prev) => ({
      ...prev,
      messages: prev.messages.map(updatePoll),
      replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.map(updatePoll)])),
    }))
  }

  const handlePoll = (ulid: string, poll: MessagePoll) => {
    setFormState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.ulid === ulid ? { ...m, poll } : m)),
      replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.map((r) => (r.ulid === ulid ? { ...r, poll } : r))])),
    }))
  }

  useChatWebSocket({
    ulid: isLocked ? undefined : String(router.query.ulid ?? ''),
    onCreateMessage: handleWsCreateMessage,
    onCreateReply: handleWsCreateReply,
    onUpdateMessage: handleWsUpdateMessage,
    onDeleteMessage: handleWsDeleteMessage,
    onToggleReaction: handleWsToggleReaction,
    onUpdatePoll: handleWsUpdatePoll,
    scrollToBottom,
  })

  const handleContent = () => setIsContent(!isContent)
  const handleDrawer = () => setIsDrawer(!isDrawer)
  const handleSound = (next: ChatSound) => {
    if (next !== ChatSound.Off) playChatSound()
    saveChatSound(next)
    setSound(next)
  }
  const handleContentExpand = () => setIsContentExpand(!isContentExpand)
  const handleMessage = (value: string) => setFormState((prev) => ({ ...prev, message: value }))
  const handleReply = (value: string) => setFormState((prev) => ({ ...prev, reply: value }))
  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))
  const handleHashtags = (hashtags: Hashtag[]) => setFormState((prev) => ({ ...prev, hashtags }))

  const handleThread = async (message: Message | null = null) => {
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

  const handleReaction = async (ulid: string, emoji: ReactionEmoji) => {
    const request: MessageReactionIn = { emoji }
    const ret = await postMessageReaction(ulid, request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    handleWsToggleReaction(ulid, user.ulid, ret.value)
  }

  const handleVote = async (ulid: string, optionUlids: string[]) => {
    const ret = await postMessagePollVote(ulid, { optionUlids })
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    handlePoll(ulid, ret.value)
  }

  const handlePollClose = async (ulid: string) => {
    const ret = await postMessagePollClose(ulid)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    handlePoll(ulid, ret.value)
  }

  const handlePollCreate = async (question: string, poll: MessagePollCreateIn) => {
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: textHtml(question), parentUlid: '', poll }
    const ret = await postMessage(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
  }

  const handleReplyPollCreate = async (question: string, poll: MessagePollCreateIn) => {
    if (!selectedMessage) return
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: textHtml(question), parentUlid: selectedMessage.ulid, poll }
    const ret = await postMessage(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
  }

  const handleAiAsk = async (question: string): Promise<boolean> => {
    const ai = await askAi(detail.ulid, question)
    if (!ai) return false
    setFormState((prev) => ({ ...prev, message: prev.message + aiBlockHtml(ai.text, t('message.ai.label'), ai.provider, ai.model) }))
    return true
  }

  const handleReplyAiAsk = async (question: string): Promise<boolean> => {
    const ai = await askAi(detail.ulid, question)
    if (!ai) return false
    setFormState((prev) => ({ ...prev, reply: prev.reply + aiBlockHtml(ai.text, t('message.ai.label'), ai.provider, ai.model) }))
    return true
  }

  const handleMessageSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || message.replace(/<[^>]*>/g, '').trim().length === 0) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: normalizeAiBlocks(message, t('message.ai.postedLabel')), parentUlid: '' }
    const ret = await postMessage(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    setFormState((prev) => ({ ...prev, message: '' }))
  }

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || !selectedMessage || reply.replace(/<[^>]*>/g, '').trim().length === 0) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, text: normalizeAiBlocks(reply, t('message.ai.postedLabel')), parentUlid: selectedMessage.ulid }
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

  return (
    <Main metaTitle="Chat">
      <MediaDetail isPublished={detail.isPublished}>
        <div className={style.chat_section}>
          <div className={style.body_row}>
            <SectionNav navRef={navRef} list={list} isDrawer={isDrawer} onNav={handleNav} onDrawer={handleDrawer} onResize={handleResize} />
            <div className={style.main_area}>
              <div className={style.main_column}>
                <SectionHeader detail={headerDetail} sound={sound} onDrawer={handleDrawer} onContent={handleContent} onSound={handleSound} />
                <div className={style.main_body}>
                  {isMemberLocked ? (
                    <div className={style.paywall_area}>
                      <PaywallMembership title={t('membership.chatWallTitle')} channelUlid={detail.channel.ulid} />
                    </div>
                  ) : isLocked && product ? (
                    <div className={style.paywall_area}>
                      <Paywall
                        title={t('media.chat.paywallTitle')}
                        label={saleEndsOn && t('media.chat.salePeriod', { date: formatNumericDate(saleEndsOn) })}
                        notice={t('media.chat.paywallNotice')}
                        product={product}
                        isSaleClosed={isSaleClosed}
                      />
                    </div>
                  ) : (
                    <SectionMain
                      messageAreaRef={messageAreaRef}
                      messages={messages}
                      focusUlid={focusUlid}
                      message={message}
                      mentionUsers={mentionUsers}
                      isDisabled={isDisabled}
                      isAiConnected={user.isAiConnected}
                      isAsking={isAsking}
                      onThread={handleThread}
                      onChange={handleMessage}
                      onSubmit={handleMessageSubmit}
                      onEdit={handleEditMessage}
                      onDelete={handleDeleteMessage}
                      onReaction={handleReaction}
                      onVote={handleVote}
                      onPollClose={handlePollClose}
                      onPollCreate={handlePollCreate}
                      onAiAsk={handleAiAsk}
                    />
                  )}
                </div>
              </div>
              <SectionThread
                threadRef={threadRef}
                selectedMessage={selectedMessage}
                replies={selectedMessage ? (replies[selectedMessage.ulid] ?? []) : []}
                focusUlid={focusUlid}
                reply={reply}
                mentionUsers={mentionUsers}
                isDisabled={isDisabled}
                isAiConnected={user.isAiConnected}
                isAsking={isAsking}
                onClose={() => handleThread()}
                onResize={handleThreadResize}
                onChange={handleReply}
                onSubmit={handleReplySubmit}
                onEdit={handleEditMessage}
                onDelete={handleDeleteMessage}
                onReaction={handleReaction}
                onVote={handleVote}
                onPollClose={handlePollClose}
                onPollCreate={handleReplyPollCreate}
                onAiAsk={handleReplyAiAsk}
              />
            </div>
            <SectionContent
              detail={headerDetail}
              series={series}
              subscriberCount={subscriberCount}
              isContent={isContent}
              isContentExpand={isContentExpand}
              isSubscribeDisabled={isSubscribeDisabled}
              isOwner={isOwner}
              onLike={handleLike}
              onSubscribe={handleSubscribe}
              onHashtags={handleHashtags}
              onContentExpand={handleContentExpand}
              onClose={handleContent}
            />
          </div>
        </div>
      </MediaDetail>
    </Main>
  )
}
