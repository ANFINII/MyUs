import { queryKeys } from 'lib/query/keys'
import { ChannelOut } from 'types/internal/channel'
import { ComicListOut } from 'types/internal/media/output'
import { deleteManageComics } from 'api/internal/manage/delete'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: ComicListOut
  page: number
}

export default function ManageComics(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  return (
    <ManageMediaList
      title="Comic"
      path="comic"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageComicAll}
      columns={(c) => [c.thumbnail, c.title, c.content, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      onDelete={deleteManageComics}
    />
  )
}
