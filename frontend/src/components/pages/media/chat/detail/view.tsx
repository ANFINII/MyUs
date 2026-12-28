import { useState, useRef, useEffect, useCallback, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { globalAdvertisesQuery } from 'lib/query/options'
import { MentionUser, MessageReply } from 'types/internal/message'
import { postLikeMedia } from 'api/internal/media/interaction/like'
import { postMessage, getMessageReplies, putMessage, deleteMessage, postMessageReaction, postMessagePollVote, putMessagePollClose } from 'api/internal/media/interaction/message'
import { getSettingNotification, putSettingNotification } from 'api/internal/user/setting'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { ChatDetailsOut } from 'api/schema/media'
import { LikeMediaIn } from 'api/schema/media/interaction/like'
import { MessageOut, MessageCreateIn, MessageUpdateIn, MessageReactionOut, MessageReactionIn, MessagePollOut, MessagePollCreateIn } from 'api/schema/media/interaction/message'
import { HashtagOut } from 'api/schema/media/metadata/hashtag'
import { SoundMode, FetchError, MediaPath, MediaType, ReactionEmoji } from 'utils/constants/enum'
import { metaTitle } from 'utils/functions/common'
import { dateLocal } from 'utils/functions/datetime'
import { hasSelfMention, messageElementId, normalizeAiBlocks, playSound, playSoundOnce, textHtml, isEmptyHtml } from 'utils/functions/media/chat'
import { isMemberLocked } from 'utils/functions/media/common'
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
import MemberGate from 'components/widgets/MemberGate'
import SectionContent from 'components/widgets/Message/SectionContent'
import SectionHeader from 'components/widgets/Message/SectionHeader'
import SectionMain from 'components/widgets/Message/SectionMain'
import SectionNav from 'components/widgets/Message/SectionNav'
import SectionThread from 'components/widgets/Message/SectionThread'
import Paywall from 'components/widgets/Paywall'
import style from './Detail.module.scss'

interface ChatDetailState {
  messages: MessageOut[]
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
  hashtags: HashtagOut[]
}

interface Props {
  data: ChatDetailsOut
  threadUlid: string
  focusUlid: string
}

export default function ChatDetail(props: Props): React.JSX.Element {
  const { data, threadUlid, focusUlid } = props
  const { detail, list, series } = data
  const { isPurchased, saleEndsOn, product } = detail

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
  const { user, updateUser } = useUser()
  const { formatNumericDate } = useDatetime()
  const { navRef, handleNav, handleResize } = useNavResize()
  const { threadRef, handleThreadResize } = useThreadResize()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const messageAreaRef = useRef<HTMLDivElement>(null)
  const globalAdvertises = useQuery(globalAdvertisesQuery(false))
  const [isContent, setIsContent] = useState<boolean>(!!globalAdvertises.data?.isAdvertise && globalAdvertises.data.items.length > 0)
  const [isContentExpand, setIsContentExpand] = useState<boolean>(false)
  const [isDrawer, setIsDrawer] = useState<boolean>(false)
  const [formState, setFormState] = useState<ChatDetailState>(initFormState)

  const { messages, replies, message, reply, selectedUlid, likeCount, joinedCount, threadCount, subscriberCount, isLike, isSubscribe, hashtags } = formState

  const scrollToBottom = useCallback(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop = messageAreaRef.current.scrollHeight
    }
  }, [])

  const messageCountRef = useRef<number>(0)
  useEffect(() => {
    if (messages.length > messageCountRef.current) scrollToBottom()
    messageCountRef.current = messages.length
  }, [messages.length, scrollToBottom])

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
      const ret = await getMessageReplies(target.ulid)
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
  const isPeriod = !!detail.endsOn && dateLocal(detail.endsOn) < dateLocal()
  const isDisabled = isPeriod || !user.isActive
  const isOwner = user.isActive && user.ulid === detail.channel.owner.ulid
  const media = { mediaPath: MediaPath.Chat, ...detail }
  const isLocked = isMemberLocked(media) || (!!product && !isOwner && !isPurchased)
  const joinPeriod = detail.endsOn ? t('media.chat.joinPeriod', { date: formatNumericDate(detail.endsOn) }) : t('media.chat.joinDays')
  const paywallLabels = saleEndsOn ? [joinPeriod, t('media.chat.salePeriod', { date: formatNumericDate(saleEndsOn) })] : [joinPeriod]
  const isSaleClosed = !!saleEndsOn && dateLocal(saleEndsOn) < dateLocal()
  const isLikeDisabled = !user.isActive || isMemberLocked(media)
  const isSubscribeDisabled = !user.isActive || user.ulid === detail.channel.owner.ulid
  const headerDetail = { ...detail, likeCount, joinedCount, threadCount, hashtags, mediaUser: { ...detail.mediaUser, isLike, isSubscribe } }
  const owner: MentionUser = { ...detail.channel.owner, isOwner: true }
  const authors = [...messages, ...Object.values(replies).flat()].map((m): MentionUser => ({ ulid: m.author.ulid, nickname: m.author.nickname, avatar: m.author.avatar, isOwner: m.author.ulid === owner.ulid }))
  const mentionUsers = [...new Map([owner, ...authors].map((u) => [u.ulid, u])).values()].filter((u) => u.ulid !== user.ulid)

  const isNewAuthor = (prev: ChatDetailState, authorUlid: string): boolean => {
    const replies = Object.values(prev.replies).flat()
    return ![...prev.messages, ...replies].some((m) => m.author.ulid === authorUlid)
  }

  const toggleReaction = <T extends MessageOut>(message: T, userUlid: string, reaction: MessageReactionOut): T => {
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
    if (user.soundMode === SoundMode.Mention) return hasSelfMention(text, user.ulid)
    return user.soundMode === SoundMode.All
  }

  const handleDrawer = () => setIsDrawer(!isDrawer)
  const handleContent = () => setIsContent(!isContent)
  const handleContentExpand = () => setIsContentExpand(!isContentExpand)
  const handleMessage = (value: string) => setFormState((prev) => ({ ...prev, message: value }))
  const handleReply = (value: string) => setFormState((prev) => ({ ...prev, reply: value }))
  const handleSubscribe = (data: SubscribeOut) => setFormState((prev) => ({ ...prev, ...data }))
  const handleHashtags = (hashtags: HashtagOut[]) => setFormState((prev) => ({ ...prev, hashtags }))

  const handleWsCreateMessage = (message: MessageOut) => {
    if (isSoundPlay(message.author.ulid, message.text)) playSoundOnce(message.ulid)
    setFormState((prev) => {
      if (prev.messages.some((m) => m.ulid === message.ulid)) return prev
      const joinedCount = isNewAuthor(prev, message.author.ulid) ? prev.joinedCount + 1 : prev.joinedCount
      return { ...prev, messages: [...prev.messages, message], joinedCount, threadCount: prev.threadCount + 1 }
    })
  }

  const handleWsCreateReply = (reply: MessageReply) => {
    if (isSoundPlay(reply.author.ulid, reply.text)) playSoundOnce(reply.ulid)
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

  const handleWsToggleReaction = (ulid: string, userUlid: string, reaction: MessageReactionOut) => {
    setFormState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.ulid === ulid ? toggleReaction(m, userUlid, reaction) : m)),
      replies: Object.fromEntries(Object.entries(prev.replies).map(([key, list]) => [key, list.map((r) => (r.ulid === ulid ? toggleReaction(r, userUlid, reaction) : r))])),
    }))
  }

  const handleWsUpdatePoll = (ulid: string, userUlid: string, votedOptionUlids: string[], poll: MessagePollOut) => {
    const updatePoll = <T extends MessageOut>(m: T): T => {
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

  const handlePoll = (ulid: string, poll: MessagePollOut) => {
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

  const handleSound = async (soundMode: SoundMode) => {
    if (soundMode !== SoundMode.Off) playSound()
    const settingRet = await getSettingNotification()
    if (settingRet.isErr()) return handleToast(FetchError.Get, true)
    const ret = await putSettingNotification({ ...settingRet.value, soundMode })
    if (ret.isErr()) return handleToast(FetchError.Put, true)
    await updateUser()
  }

  const handleThread = async (message: MessageOut | null = null) => {
    const chatUlid = String(router.query.ulid ?? '')
    if (message !== null && message.ulid !== selectedUlid) {
      const ret = await getMessageReplies(message.ulid)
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

  const handleMessageSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || isEmptyHtml(message)) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, parentUlid: '', text: normalizeAiBlocks(message, t('message.ai.postedLabel')), poll: undefined }
    const ret = await postMessage(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    setFormState((prev) => ({ ...prev, message: '' }))
  }

  const handleEditMessage = async (ulid: string, text: string) => {
    const request: MessageUpdateIn = { text: normalizeAiBlocks(text, t('message.ai.postedLabel')) }
    const ret = await putMessage(ulid, request)
    if (ret.isErr()) return handleToast(FetchError.Put, true)
    handleWsUpdateMessage(ulid, request.text)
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
    const ret = await putMessagePollClose(ulid)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    handlePoll(ulid, ret.value)
  }

  const handlePollCreate = async (question: string, poll: MessagePollCreateIn) => {
    const request: MessageCreateIn = { chatUlid: detail.ulid, parentUlid: '', text: textHtml(question), poll }
    const ret = await postMessage(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
  }

  const handleReplySubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (loading || !selectedMessage || isEmptyHtml(reply)) return
    handleLoading(true)
    const request: MessageCreateIn = { chatUlid: detail.ulid, parentUlid: selectedMessage.ulid, text: normalizeAiBlocks(reply, t('message.ai.postedLabel')), poll: undefined }
    const ret = await postMessage(request)
    handleLoading(false)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
    setFormState((prev) => ({ ...prev, reply: '' }))
  }

  const handleReplyPollCreate = async (question: string, poll: MessagePollCreateIn) => {
    if (!selectedMessage) return
    const request: MessageCreateIn = { chatUlid: detail.ulid, parentUlid: selectedMessage.ulid, text: textHtml(question), poll }
    const ret = await postMessage(request)
    if (ret.isErr()) return handleToast(FetchError.Post, true)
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
    <Main metaTitle={metaTitle(detail.title, detail.channel.name)}>
      <MediaDetail isPublished={detail.isPublished}>
        <div className={style.chat_section}>
          <div className={style.body_row}>
            <SectionNav navRef={navRef} ulid={detail.ulid} list={list} isDrawer={isDrawer} onNav={handleNav} onDrawer={handleDrawer} onResize={handleResize} />
            <div className={style.main_area}>
              <div className={style.main_column}>
                <SectionHeader detail={headerDetail} onDrawer={handleDrawer} onContent={handleContent} onSound={handleSound} />
                <div className={style.main_body}>
                  <MemberGate media={media} className={style.member_area}>
                    {!isMemberLocked(media) && isLocked && product ? (
                      <div className={style.paywall_area} data-chat-scroll>
                        <Paywall
                          kind="chat"
                          heading={t('media.chat.paywallTitle')}
                          title={detail.title}
                          thumbnail={detail.thumbnail}
                          name={t('purchase.paidChat')}
                          labels={paywallLabels}
                          isCenter
                          channel={detail.channel}
                          product={product}
                          isSaleClosed={isSaleClosed}
                          queryKey={queryKeys.mediaChat(detail.ulid)}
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
                        onThread={handleThread}
                        onChange={handleMessage}
                        onSubmit={handleMessageSubmit}
                        onEdit={handleEditMessage}
                        onDelete={handleDeleteMessage}
                        onReaction={handleReaction}
                        onVote={handleVote}
                        onPollClose={handlePollClose}
                        onPollCreate={handlePollCreate}
                      />
                    )}
                  </MemberGate>
                </div>
              </div>
              <SectionThread
                selectedMessage={selectedMessage}
                replies={selectedMessage ? (replies[selectedMessage.ulid] ?? []) : []}
                focusUlid={focusUlid}
                reply={reply}
                mentionUsers={mentionUsers}
                isDisabled={isDisabled}
                threadRef={threadRef}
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
              />
            </div>
            <SectionContent
              detail={headerDetail}
              series={series}
              subscriberCount={subscriberCount}
              isContent={isContent}
              isContentExpand={isContentExpand}
              isLikeDisabled={isLikeDisabled}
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
