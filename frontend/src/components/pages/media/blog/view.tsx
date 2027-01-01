import { BlogListOut } from 'api/schema/media'
import BlogCard from 'components/widgets/Card/Media/Blog'
import MediaList from '../_container/List'

interface Props {
  data: BlogListOut
  page: number
}

export default function Blogs(props: Props): React.JSX.Element {
  const { data, page } = props

  return <MediaList title="Blog" data={data} page={page} Content={BlogCard} />
}
