import { queryKeys } from 'lib/query/keys'
import { deleteBlogs } from 'api/internal/media/delete'
import { ChannelOut } from 'api/schema/channel/channel'
import { BlogListOut } from 'api/schema/media/media'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: ChannelOut[]
  data: BlogListOut
  page: number
}

export default function ManageBlogs(props: Props): React.JSX.Element {
  const { channels, data, page } = props

  return (
    <ManageMediaList
      title="Blog"
      path="blog"
      channels={channels}
      data={data}
      page={page}
      queryKey={queryKeys.manageBlogAll}
      columns={(c) => [c.thumbnail, c.title, c.content, c.view, c.like, c.detail, c.publish, c.publishedAt]}
      onDelete={deleteBlogs}
    />
  )
}
