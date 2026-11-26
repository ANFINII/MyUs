import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { ErrorOut } from 'types/internal/common'
import { RelationIn } from 'types/internal/relation'
import { apiManageRelation, apiManageRelationChild } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const putManageRelation = async (mediaType: string, ulid: string, request: RelationIn): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').put(apiManageRelation(mediaType, ulid), camelSnake(request)))
}

export const deleteManageRelationChild = async (mediaType: string, ulid: string, childType: string, childUlid: string): Promise<ApiOut<ErrorOut>> => {
  return await apiOut(apiClient('json').delete(apiManageRelationChild(mediaType, ulid, childType, childUlid)))
}
