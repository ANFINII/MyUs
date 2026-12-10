import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { relationQuery } from 'lib/query/options'
import { RelationOut, RelationItemOut } from 'api/schema/media/metadata/relation'
import { MediaPath } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { capitalize } from 'utils/functions/common'
import IconBadge from 'components/parts/Icon/Badge'
import IconEdit from 'components/parts/Icon/Edit'
import Link from 'components/parts/Link'
import MediaRelationEdit from './Edit'
import style from './Relation.module.scss'

const PARENT_VISIBLE_COUNT = 3

interface Props {
  mediaPath: MediaPath
  mediaUlid: string
  isOwner: boolean
}

export default function MediaRelation(props: Props): React.JSX.Element {
  const { mediaPath, mediaUlid, isOwner } = props
  const mediaType = capitalize(mediaPath)

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isAll, setIsAll] = useState<boolean>(false)
  const { data } = useQuery(relationQuery(mediaType, mediaUlid))

  const parents = data?.parents ?? []
  const visibleParents = isAll ? parents : parents.slice(0, PARENT_VISIBLE_COUNT)
  const isOverflow = parents.length > PARENT_VISIBLE_COUNT

  const handleEdit = () => setIsEdit(true)
  const handleCancel = () => setIsEdit(false)
  const handleAll = () => setIsAll(!isAll)

  const handleSave = (saved: RelationItemOut[]) => {
    queryClient.setQueryData<RelationOut>(queryKeys.mediaRelation(mediaType, mediaUlid), (prev) => prev && { ...prev, parents: saved })
    setIsEdit(false)
  }

  if (isEdit) return <MediaRelationEdit mediaType={mediaType} mediaUlid={mediaUlid} parents={parents} onSave={handleSave} onCancel={handleCancel} />
  if (parents.length === 0 && !isOwner) return <></>

  return (
    <div className={style.relation}>
      <div className={style.header}>
        {parents.length > 0 && <span className={style.label}>{t('media.relation.parents')}</span>}
        {isOwner && (
          <span className={style.edit_button} onClick={handleEdit}>
            <IconEdit size="14" />
            {parents.length === 0 && <span>{t('media.relation.select')}</span>}
          </span>
        )}
      </div>
      {parents.length > 0 && (
        <div className={style.parents}>
          {visibleParents.map((parent) => (
            <Link key={parent.ulid} href={`/media/${mediaPathMap[parent.mediaType]}/${parent.ulid}`} className={style.parent}>
              <IconBadge size="12" />
              <span className={style.title}>{parent.title}</span>
            </Link>
          ))}
          {isOverflow && (
            <span className={style.all} onClick={handleAll}>
              {isAll ? t('action.close') : t('media.relation.viewAll')}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
