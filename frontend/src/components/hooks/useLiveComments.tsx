import { Dispatch, SetStateAction } from 'react'
import { CommentOut } from 'api/schema/media/interaction/comment'
import { WsCommand } from 'utils/constants/enum'
import { toDate } from 'utils/functions/datetime'
import { useWebSocket } from 'components/hooks/useWebSocket'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'

type LiveEvent = { command: WsCommand.CreateComment; message: Pick<CommentOut, 'ulid' | 'text' | 'author'> & { createdAt: string; updatedAt: string } }

export function useLiveComments(ulid: string | undefined, setFormState: Dispatch<SetStateAction<MediaDetailState>>): void {
  const handleLiveEvent = (data: LiveEvent) => {
    const { createdAt, updatedAt, ...message } = data.message
    const comment: CommentOut = { ...message, createdAt: toDate(createdAt), updatedAt: toDate(updatedAt), likeCount: 0, isCommentLike: false, replys: [] }
    setFormState((prev) => (prev.comments.some((c) => c.ulid === comment.ulid) ? prev : { ...prev, comments: [comment, ...prev.comments] }))
  }

  useWebSocket({ path: ulid && `/ws/live/${ulid}`, onMessage: handleLiveEvent })
}
