import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from 'lib/query/keys'
import { relationQuery } from 'lib/query/options'
import { RelationOut, RelationItemOut } from 'api/schema/media/metadata/relation'
import { MediaPath } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { capitalize } from 'utils/functions/common'
import IconEdit from 'components/parts/Icon/Edit'
import Link from 'components/parts/Link'
import MediaRelationEdit from './Edit'
import style from './Relation.module.scss'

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
  const { data } = useQuery(relationQuery(mediaType, mediaUlid))

  const parents = data?.parents ?? []
  const count = data?.count ?? 0

  const handleEdit = () => setIsEdit(true)
  const handleCancel = () => setIsEdit(false)

  const handleSave = (saved: RelationItemOut[]) => {
    queryClient.setQueryData<RelationOut>(queryKeys.mediaRelation(mediaType, mediaUlid), (prev) => prev && { ...prev, parents: saved })
    setIsEdit(false)
  }

  if (isEdit) return <MediaRelationEdit mediaType={mediaType} mediaUlid={mediaUlid} parents={parents} onSave={handleSave} onCancel={handleCancel} />
  if (parents.length === 0 && count === 0 && !isOwner) return <></>

  return (
    <div className={style.relation}>
      {parents.length > 0 && (
        <div className={style.parents}>
          <span className={style.label}>{t('media.relation.parents')}</span>
          {parents.map((parent) => (
            <Link key={parent.ulid} href={`/media/${mediaPathMap[parent.mediaType]}/${parent.ulid}`} className={style.parent}>
              {parent.title}
            </Link>
          ))}
        </div>
      )}
      {count > 0 && (
        <Link href={`/media/${mediaPath}/${mediaUlid}/relation`} className={style.children}>
          {t('media.relation.children', { count })}
        </Link>
      )}
      {isOwner && (
        <span className={style.edit_button} onClick={handleEdit}>
          <IconEdit size="14" />
          {parents.length === 0 && <span>{t('media.relation.select')}</span>}
        </span>
      )}
    </div>
  )
}
