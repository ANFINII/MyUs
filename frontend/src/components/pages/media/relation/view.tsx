import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { errorMessage } from 'lib/error'
import { queryKeys } from 'lib/query/keys'
import { deleteRelationChild } from 'api/internal/media/metadata/relation'
import { RelationChildrenOut, RelationItemOut } from 'api/schema/media/metadata/relation'
import { Fetch, FetchError, MediaSort } from 'utils/constants/enum'
import { mediaPathMap } from 'utils/constants/map'
import { MEDIA_SORTS } from 'utils/functions/common'
import { relationItems } from 'utils/functions/media/common'
import { useDatetime } from 'components/hooks/useDatetime'
import { useListQuery } from 'components/hooks/useListQuery'
import { useToast } from 'components/hooks/useToast'
import Main from 'components/layout/Main'
import Avatar from 'components/parts/Avatar'
import Badge from 'components/parts/Badge'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconBadge from 'components/parts/Icon/Badge'
import IconChevron from 'components/parts/Icon/Chevron'
import Link from 'components/parts/Link'
import HStack from 'components/parts/Stack/Horizontal'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import FilterChips from 'components/widgets/FilterChips'
import ListFilter from 'components/widgets/ListCard/Filter'
import Empty from 'components/widgets/Status/Empty'
import style from './Relation.module.scss'

interface Props {
  data: RelationChildrenOut
  sort: MediaSort
}

export default function MediaRelationChildren(props: Props): React.JSX.Element {
  const { data, sort } = props
  const { isOwner, parent, children } = data

  const queryClient = useQueryClient()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { formatNumericDate } = useDatetime()
  const { handleFilter } = useListQuery()
  const [isRemove, setIsRemove] = useState<boolean>(false)

  const items = relationItems(children)
  const sortOptions = MEDIA_SORTS.map((value) => ({ label: t(`sort.${value}`), value }))
  const filterItems = [{ key: 'sort', label: t('action.sort'), value: sort, options: sortOptions }]
  const handleRemove = () => setIsRemove(!isRemove)

  const handleDelete = (item: RelationItemOut) => async () => {
    const ret = await deleteRelationChild(parent.mediaType, parent.ulid, item.mediaType, item.ulid)
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Delete), true)
      return
    }
    const keep = <T extends { ulid: string }>(list: T[]): T[] => list.filter((m) => m.ulid !== item.ulid)
    queryClient.setQueryData<RelationChildrenOut>(queryKeys.mediaRelationChildren(parent.mediaType, parent.ulid, sort), (prev) => {
      if (!prev) return prev
      const { videos, audios, blogs, comics, pictures, chats } = prev.children
      return { ...prev, children: { videos: keep(videos), audios: keep(audios), blogs: keep(blogs), comics: keep(comics), pictures: keep(pictures), chats: keep(chats) } }
    })
    handleToast(Fetch.Delete, false)
  }

  const button =
    items.length > 0 ? (
      <HStack gap="4">
        {isOwner && <Button name={isRemove ? t('status.back') : t('media.relation.removeList')} color="white" onClick={handleRemove} />}
        <ListFilter items={filterItems} onApply={handleFilter} />
      </HStack>
    ) : undefined

  return (
    <Main title={t('media.relation.title')} button={button}>
      <FilterChips items={filterItems} onApply={handleFilter} />
      <Link href={`/media/${mediaPathMap[parent.mediaType]}/${parent.ulid}`} className={style.parent}>
        <ExImage src={parent.thumbnail} alt={parent.title} width="104" height="58" className={style.parent_thumbnail} />
        <span className={style.parent_text}>
          <Badge label={t('media.relation.parents')} color="yellow" icon={<IconBadge size="12" className={style.parent_icon} />} />
          <span className={style.parent_info}>
            <Avatar src={parent.channelAvatar} title={parent.channelName} size="32" />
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
              <Button name={t('action.remove')} color="white" size="s" onClick={handleDelete(item)} />
            </li>
          ))}
        </ul>
      ) : (
        <MediaIndexList media={children} />
      )}
    </Main>
  )
}
