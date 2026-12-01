import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { MessageOut, MessageLinkOut, MessageCreateIn, MessageUpdateIn, MessageReactionOut, MessageReactionIn, MessagePollOut, MessagePollVoteIn, MessageAiIn, MessageAiOut } from 'types/internal/message'
import { apiMessages, apiMessageLinks, apiMessageAi, apiMessage, apiMessageReaction, apiMessagePollVote, apiMessagePollClose } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

const AI_TIMEOUT_MS = 90000

export const postMessage = async (request: MessageCreateIn): Promise<ApiOut<MessageOut>> => {
  return await apiOut(apiClient('json').post(apiMessages, camelSnake({ ...request, poll: request.poll ? { ...request.poll, endsAt: request.poll.endsAt ?? null } : null })))
}

export const getMessageLinks = async (ulids: string[]): Promise<ApiOut<MessageLinkOut[]>> => {
  return await apiOut(apiClient('json').get(apiMessageLinks, { params: { ulids } }))
}

export const getReplies = async (ulid: string): Promise<ApiOut<MessageOut[]>> => {
  return await apiOut(apiClient('json').get(apiMessage(ulid)))
}

export const putMessage = async (ulid: string, request: MessageUpdateIn): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').put(apiMessage(ulid), camelSnake(request)))
}

export const deleteMessage = async (ulid: string): Promise<ApiOut<void>> => {
  return await apiOut(apiClient('json').delete(apiMessage(ulid)))
}

export const postMessageReaction = async (ulid: string, request: MessageReactionIn): Promise<ApiOut<MessageReactionOut>> => {
  return await apiOut(apiClient('json').post(apiMessageReaction(ulid), camelSnake(request)))
}

export const deleteMessageReaction = async (ulid: string, request: MessageReactionIn): Promise<ApiOut<MessageReactionOut>> => {
  return await apiOut(apiClient('json').delete(apiMessageReaction(ulid), { data: camelSnake(request) }))
}

export const postMessagePollVote = async (ulid: string, request: MessagePollVoteIn): Promise<ApiOut<MessagePollOut>> => {
  return await apiOut(apiClient('json').post(apiMessagePollVote(ulid), camelSnake(request)))
}

export const putMessagePollClose = async (ulid: string): Promise<ApiOut<MessagePollOut>> => {
  return await apiOut(apiClient('json').put(apiMessagePollClose(ulid)))
}

export const postMessageAi = async (request: MessageAiIn): Promise<ApiOut<MessageAiOut>> => {
  return await apiOut(apiClient('json', AI_TIMEOUT_MS).post(apiMessageAi, camelSnake(request)))
}
