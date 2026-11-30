import { BlogListOut } from 'types/internal/media/output'
import { MediaSort } from 'utils/constants/enum'
import BlogCard from 'components/widgets/Card/Media/Blog'
import MediaList from '../_container/List'

interface Props {
  data: BlogListOut
  sort: MediaSort
  page: number
}

export default function Blogs(props: Props): React.JSX.Element {
  const { data, sort, page } = props

  return <MediaList title="Blog" data={data} sort={sort} page={page} Content={BlogCard} />
}
