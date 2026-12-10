import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteRelationChild } from 'api/internal/media/metadata/relation'
import { RelationChildrenOut, RelationItemOut } from 'api/schema/media/metadata/relation'
import { Fetch, FetchError, RelationSort } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { relationItems, sortRelation } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconChevron from 'components/parts/Icon/Chevron'
import SelectBox from 'components/parts/Input/SelectBox'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import ParentLabel from 'components/widgets/ParentLabel'
import Empty from 'components/widgets/Status/Empty'
import style from './Relation.module.scss'

interface Props {
  data: RelationChildrenOut
}

export default function MediaRelationChildren(props: Props): React.JSX.Element {
  const { data } = props
  const { isOwner, parent, children } = data

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { formatNumericDate } = useDatetime()
  const { handleToast } = useToast()
  const [isRemove, setIsRemove] = useState<boolean>(false)
  const [sort, setSort] = useState<RelationSort>(RelationSort.Latest)

  const sortedChildren = sortRelation(children, sort)
  const items = relationItems(sortedChildren)
  const sortOptions = Object.values(RelationSort).map((value) => ({ label: t(`media.relation.sort.${value}`), value }))

  const handleRemove = () => setIsRemove(!isRemove)

  const handleSort = (e: ChangeEvent<HTMLSelectElement>) => {
    const next = Object.values(RelationSort).find((value) => value === e.target.value)
    if (next) setSort(next)
  }

  const handleDelete = (item: RelationItemOut) => async () => {
    const ret = await deleteRelationChild(parent.mediaType, parent.ulid, item.mediaType, item.ulid)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    const keep = <T extends { ulid: string }>(list: T[]): T[] => list.filter((m) => m.ulid !== item.ulid)
    queryClient.setQueryData<RelationChildrenOut>(queryKeys.mediaRelationChildren(parent.mediaType, parent.ulid), (prev) => {
      if (!prev) return prev
      const { videos, audios, blogs, comics, pictures, chats } = prev.children
      return { ...prev, children: { videos: keep(videos), audios: keep(audios), blogs: keep(blogs), comics: keep(comics), pictures: keep(pictures), chats: keep(chats) } }
    })
    handleToast(Fetch.Delete, false)
  }

  const button =
    items.length > 0 ? (
      <HStack gap="2">
        {isOwner && <Button color="white" size="s" name={isRemove ? t('status.back') : t('media.relation.removeList')} onClick={handleRemove} />}
        <SelectBox size="s" value={sort} options={sortOptions} onChange={handleSort} />
      </HStack>
    ) : undefined

  return (
    <Main title={t('media.relation.title')} button={button}>
      <Link href={`/media/${mediaPathMap[parent.mediaType]}/${parent.ulid}`} className={style.parent}>
        <ExImage src={parent.thumbnail} alt={parent.title} width="104" height="58" className={style.parent_thumbnail} />
        <span className={style.parent_text}>
          <ParentLabel />
          <span className={style.parent_info}>
            <Avatar src={parent.channelAvatar} size="32" title={parent.channelName} />
            <span className={style.parent_lines}>
              <span className={style.title}>{parent.title}</span>
              <span className={style.meta}>
                <span>{parent.channelName}</span>
                <span>{formatNumericDate(parent.publishedAt)}</span>
              </span>
            </span>
          </span>
        </span>
        <span className={style.go}>
          <IconChevron size="12" type="right" />
        </span>
      </Link>
      {items.length === 0 ? (
        <Empty content={t('media.relation.none')} />
      ) : isRemove ? (
        <ul className={style.remove_list}>
          {items.map((item) => (
            <li key={item.ulid} className={style.remove_row}>
              <ExImage src={item.thumbnail} alt={item.title} width="64" height="36" className={style.thumbnail} />
              <div className={style.remove_text}>
                <span className={style.remove_title}>{item.title}</span>
                <span className={style.remove_channel}>{item.channelName}</span>
              </div>
              <Button color="white" size="s" name={t('action.remove')} onClick={handleDelete(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <MediaIndexList media={sortedChildren} />
      )}
    </Main>
  )
}
