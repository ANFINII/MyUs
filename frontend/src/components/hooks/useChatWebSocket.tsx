import { useEffect, useEffectEvent } from 'react'
import { API_URL } from 'lib/config'
import { MessageReply } from 'types/internal/message'
import { MessageOut, MessagePollOut, MessageReactionOut } from 'api/schema/media/interaction/message'
import { WsCommand } from 'utils/constants/enum'
import { snakeCamel } from 'utils/functions/convert'

const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 30000

type ChatEvent =
  | { command: WsCommand.CreateMessage; message: Omit<MessageOut, 'replyCount' | 'replyAuthors'> }
  | { command: WsCommand.CreateReplyMessage; message: Omit<MessageReply, 'replyCount' | 'replyAuthors'> }
  | { command: WsCommand.UpdateMessage; message: { ulid: string; text: string } }
  | { command: WsCommand.DeleteMessage; message: { ulid: string } }
  | { command: WsCommand.ToggleReaction; message: MessageReactionOut & { ulid: string; userUlid: string } }
  | { command: WsCommand.UpdatePoll; message: { ulid: string; userUlid: string; votedOptionUlids: string[]; poll: MessagePollOut } }

interface Props {
  ulid: string | undefined
  onCreateMessage: (message: MessageOut) => void
  onCreateReply: (reply: MessageReply) => void
  onUpdateMessage: (ulid: string, text: string) => void
  onDeleteMessage: (ulid: string) => void
  onToggleReaction: (ulid: string, userUlid: string, reaction: MessageReactionOut) => void
  onUpdatePoll: (ulid: string, userUlid: string, votedOptionUlids: string[], poll: MessagePollOut) => void
  scrollToBottom: () => void
}

export function useChatWebSocket(props: Props): void {
  const { ulid, onCreateMessage, onCreateReply, onUpdateMessage, onDeleteMessage, onToggleReaction, onUpdatePoll, scrollToBottom } = props

  const handleChatEvent = useEffectEvent((data: ChatEvent) => {
    switch (data.command) {
      case WsCommand.CreateMessage: {
        onCreateMessage({ ...data.message, replyCount: 0, replyAuthors: [] })
        scrollToBottom()
        break
      }
      case WsCommand.CreateReplyMessage: {
        onCreateReply({ ...data.message, replyCount: 0, replyAuthors: [] })
        break
      }
      case WsCommand.UpdateMessage: {
        onUpdateMessage(data.message.ulid, data.message.text)
        break
      }
      case WsCommand.DeleteMessage: {
        onDeleteMessage(data.message.ulid)
        break
      }
      case WsCommand.ToggleReaction: {
        const { ulid, userUlid, ...reaction } = data.message
        onToggleReaction(ulid, userUlid, reaction)
        break
      }
      case WsCommand.UpdatePoll: {
        const { ulid, userUlid, votedOptionUlids, poll } = data.message
        onUpdatePoll(ulid, userUlid, votedOptionUlids, poll)
        break
      }
    }
  })

  useEffect(() => {
    if (!ulid) return

    const apiUrl = new URL(API_URL)
    const wsScheme = apiUrl.protocol === 'https:' ? 'wss' : 'ws'
    const url = `${wsScheme}://${apiUrl.host}/ws/chat/detail/${ulid}`
    let ws: WebSocket | null = null
    let timer: ReturnType<typeof setTimeout> | null = null
    let retry = 0
    let isClosed = false

    const connect = () => {
      ws = new WebSocket(url)
      ws.onopen = () => {
        retry = 0
      }
      ws.onmessage = (event: MessageEvent<string>) => {
        handleChatEvent(snakeCamel(JSON.parse(event.data)) as ChatEvent)
      }
      ws.onclose = () => {
        if (isClosed) return
        timer = setTimeout(connect, Math.min(RECONNECT_BASE_MS * 2 ** retry, RECONNECT_MAX_MS))
        retry += 1
      }
    }

    connect()

    return () => {
      isClosed = true
      if (timer) clearTimeout(timer)
      ws?.close()
    }
  }, [ulid])
}
