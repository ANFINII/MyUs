import { MessageReply } from 'types/internal/message'
import { MessageOut, MessagePollOut, MessageReactionOut } from 'api/schema/media/interaction/message'
import { WsCommand } from 'utils/constants/enum'
import { useWebSocket } from 'components/hooks/useWebSocket'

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

  const handleChatEvent = (data: ChatEvent) => {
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
  }

  useWebSocket({ path: ulid && `/ws/chat/detail/${ulid}`, onMessage: handleChatEvent })
}
