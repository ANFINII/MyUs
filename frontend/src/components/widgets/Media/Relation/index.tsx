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
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import MediaRelationEdit from './Edit'
import style from './Relation.module.scss'

interface Props {
  mediaPath: MediaPath
  mediaUlid: string
  createdAt: Date
  isOwner: boolean
}

export default function MediaRelation(props: Props): React.JSX.Element {
  const { mediaPath, mediaUlid, createdAt, isOwner } = props
  const mediaType = capitalize(mediaPath)

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const [isEdit, setIsEdit] = useState<boolean>(false)
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const { data } = useQuery(relationQuery(mediaType, mediaUlid))

  const parents = data?.parents ?? []

  const handleEdit = () => setIsEdit(true)
  const handleCancel = () => setIsEdit(false)
  const handleOpen = () => setIsOpen(!isOpen)

  const handleSave = (saved: RelationItemOut[]) => {
    queryClient.setQueryData<RelationOut>(queryKeys.mediaRelation(mediaType, mediaUlid), (prev) => prev && { ...prev, parents: saved })
    setIsEdit(false)
    setIsOpen(saved.length > 0)
  }

  if (isEdit) return <MediaRelationEdit mediaType={mediaType} mediaUlid={mediaUlid} createdAt={createdAt} parents={parents} onSave={handleSave} onCancel={handleCancel} />
  if (parents.length === 0 && !isOwner) return <></>

  return (
    <div className={style.relation}>
      {parents.length > 0 && (
        <div className={style.header} onClick={handleOpen}>
          <span className={style.label}>
            <IconChevron size="12" weight="medium" type={isOpen ? 'down' : 'right'} />
            <span className={style.text}>{t('media.relation.parents')}</span>
          </span>
          {!isOpen && <span className={style.count}>{t('count.items', { count: parents.length })}</span>}
        </div>
      )}
      {(isOpen || parents.length === 0) && (
        <div className={style.parents}>
          {parents.map((parent) => (
            <Link key={parent.ulid} href={`/media/${mediaPathMap[parent.mediaType]}/${parent.ulid}`} className={style.parent}>
              <IconBadge size="12" />
              <span className={style.title}>{parent.title}</span>
            </Link>
          ))}
          {isOwner && (
            <span className={style.edit_button} onClick={handleEdit}>
              ＋ {parents.length === 0 ? t('media.relation.select') : t('media.relation.add')}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
