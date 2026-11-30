import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { RelationOut, RelationChildrenOut } from 'types/internal/relation'
import { apiRelation, apiRelationChildren } from 'api/uri'

export const getRelation = async (mediaType: string, ulid: string): Promise<ApiOut<RelationOut>> => {
  return await apiOut(apiClient('json').get(apiRelation(mediaType, ulid)))
}

export const getRelationChildren = async (mediaType: string, ulid: string): Promise<ApiOut<RelationChildrenOut>> => {
  return await apiOut(apiClient('json').get(apiRelationChildren(mediaType, ulid)))
}
