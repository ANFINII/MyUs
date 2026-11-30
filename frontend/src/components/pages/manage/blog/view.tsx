import { queryKeys } from 'lib/query/keys'
import { Channel } from 'types/internal/channel'
import { BlogList } from 'types/internal/media/output'
import { deleteManageBlogs } from 'api/internal/manage/delete'
import ManageMediaList from '../_container/MediaList'

interface Props {
  channels: Channel[]
  data: BlogList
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
      onDelete={deleteManageBlogs}
    />
  )
}
