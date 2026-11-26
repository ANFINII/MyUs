import { apiClient } from 'lib/axios/internal'
import { ApiOut, apiOut } from 'lib/error'
import { Relation, RelationChildren } from 'types/internal/relation'
import { apiRelation, apiRelationChildren } from 'api/uri'

export const getRelation = async (mediaType: string, ulid: string): Promise<ApiOut<Relation>> => {
  return await apiOut(apiClient('json').get(apiRelation(mediaType, ulid)))
}

export const getRelationChildren = async (mediaType: string, ulid: string): Promise<ApiOut<RelationChildren>> => {
  return await apiOut(apiClient('json').get(apiRelationChildren(mediaType, ulid)))
}
