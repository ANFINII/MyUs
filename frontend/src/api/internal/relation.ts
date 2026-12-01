import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { SuccessOut } from 'types/internal/common'
import { RelationOut, RelationChildrenOut, RelationIn } from 'types/internal/relation'
import { apiRelation, apiRelationChildren, apiRelationChild } from 'api/uri'
import { camelSnake } from 'utils/functions/convert'

export const getRelation = async (mediaType: string, ulid: string): Promise<ApiOut<RelationOut>> => {
  return await apiOut(apiClient('json').get(apiRelation(mediaType, ulid)))
}

export const getRelationChildren = async (mediaType: string, ulid: string): Promise<ApiOut<RelationChildrenOut>> => {
  return await apiOut(apiClient('json').get(apiRelationChildren(mediaType, ulid)))
}

export const putRelation = async (mediaType: string, ulid: string, request: RelationIn): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').put(apiRelation(mediaType, ulid), camelSnake(request)))
}

export const deleteRelationChild = async (mediaType: string, ulid: string, childType: string, childUlid: string): Promise<ApiOut<SuccessOut>> => {
  return await apiOut(apiClient('json').delete(apiRelationChild(mediaType, ulid, childType, childUlid)))
}
