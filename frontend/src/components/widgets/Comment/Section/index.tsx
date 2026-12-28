import { ChangeEvent, Dispatch, SetStateAction, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postComment } from 'api/internal/media/interaction/comment'
import { CommentCreateIn } from 'api/schema/media/interaction/comment'
import { CommentSort, FetchError } from 'utils/constants/enum'
import { pathMediaName } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { commentTypeNameEnum, sortComments } from 'utils/functions/media/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import ButtonClose from 'components/parts/Button/Close'
import ButtonMore from 'components/parts/Button/More'
import Select from 'components/parts/Input/Select'
import CommentContent from 'components/widgets/Comment/Content'
import CommentInput from 'components/widgets/Comment/Input'
import { MediaDetailState } from 'components/widgets/Media/Detail/Left'
import style from './Section.module.scss'

const COMMENT_PAGE_SIZE = 20

interface Props {
  ulid: string
  comments: MediaDetailState['comments']
  className?: string
  onClose?: () => void
  setFormState: Dispatch<SetStateAction<MediaDetailState>>
}

export default function CommentSection(props: Props): React.JSX.Element {
  const { ulid, comments, className, onClose, setFormState } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [text, setText] = useState<string>('')
  const [commentLimit, setCommentLimit] = useState<number>(COMMENT_PAGE_SIZE)
  const [commentSort, setCommentSort] = useState<CommentSort>(CommentSort.Latest)

  const commentRest = comments.length - commentLimit
  const sortOptions = Object.values(CommentSort).map((value) => ({ label: t(`commentSort.${value}`), value }))

  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)
  const handleCommentMore = () => setCommentLimit(commentLimit + COMMENT_PAGE_SIZE)
  const handleCommentClose = () => setCommentLimit(COMMENT_PAGE_SIZE)

  const handleCommentSort = (e: ChangeEvent<HTMLSelectElement>) => {
    setCommentSort(e.target.value as CommentSort)
    setCommentLimit(COMMENT_PAGE_SIZE)
  }

  const handleMediaComment = async () => {
    handleLoading(true)
    const typeName = commentTypeNameEnum(pathMediaName(router.pathname))
    const request: CommentCreateIn = { typeName, objectUlid: ulid, parentUlid: '', text }
    const ret = await postComment(request)
    if (ret.isErr()) {
      handleLoading(false)
      handleToast(FetchError.Post, true)
      return
    }
    const data = ret.value
    setText('')
    setFormState((prev) => ({ ...prev, comments: [data, ...prev.comments.filter((c) => c.ulid !== data.ulid)] }))
    handleLoading(false)
  }

  return (
    <section className={cx(style.comment, className)}>
      <div className={cx(style.head, onClose && style.closable)}>
        <h3>
          {t('comment.title')}
          <span>{t('comment.count', { count: comments.length })}</span>
        </h3>
        <div className={style.head_right}>
          <Select value={commentSort} aria-label={t('comment.sort')} className={style.sort} options={sortOptions} onChange={handleCommentSort} />
          {onClose && <ButtonClose title={t('action.close')} size="l" onClick={onClose} />}
        </div>
      </div>
      <CommentInput value={text} loading={loading} onChange={handleComment} onClick={handleMediaComment} />
      {sortComments(comments, commentSort)
        .slice(0, commentLimit)
        .map((comment) => (
          <CommentContent key={comment.ulid} objectUlid={ulid} comment={comment} setFormState={setFormState} />
        ))}
      {comments.length > COMMENT_PAGE_SIZE && (
        <ButtonMore name={commentRest > 0 ? t('comment.more') : t('action.close')} onClick={commentRest > 0 ? handleCommentMore : handleCommentClose} />
      )}
    </section>
  )
}
