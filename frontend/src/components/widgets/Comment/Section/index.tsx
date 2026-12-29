import { ChangeEvent, Dispatch, SetStateAction, TransitionEvent, useRef, useState } from 'react'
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
import ActionList from 'components/parts/Action/List'
import ButtonCircle from 'components/parts/Button/Circle'
import ButtonClose from 'components/parts/Button/Close'
import ButtonMore from 'components/parts/Button/More'
import IconChat from 'components/parts/Icon/Chat'
import IconHeart from 'components/parts/Icon/Heart'
import IconSort from 'components/parts/Icon/Sort'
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
  const sortRef = useRef<HTMLDivElement>(null)
  const [isInput, setIsInput] = useState<boolean>(false)
  const [isSort, setIsSort] = useState<boolean>(false)
  const [text, setText] = useState<string>('')
  const [commentLimit, setCommentLimit] = useState<number>(COMMENT_PAGE_SIZE)
  const [commentSort, setCommentSort] = useState<CommentSort>(CommentSort.Latest)

  const commentRest = comments.length - commentLimit
  const isHeadOnly = !onClose && !isInput && comments.length === 0

  const sortIcons = {
    [CommentSort.Popular]: <IconHeart size="16" type="off" />,
    [CommentSort.Latest]: <IconSort size="16" type="down" />,
    [CommentSort.Oldest]: <IconSort size="16" type="up" />,
  }

  const handleComment = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)
  const handleCommentMore = () => setCommentLimit(commentLimit + COMMENT_PAGE_SIZE)
  const handleCommentClose = () => setCommentLimit(COMMENT_PAGE_SIZE)

  const handleInput = () => setIsInput(!isInput)
  const handleSort = () => setIsSort(!isSort)
  const handleSortClose = () => setIsSort(false)

  const handleInputCancel = () => {
    setText('')
    setIsInput(false)
  }

  const handleInputShown = (e: TransitionEvent<HTMLDivElement>) => {
    if (isInput && e.propertyName === 'grid-template-rows') e.currentTarget.querySelector('textarea')?.focus()
  }

  const handleCommentSort = (value: CommentSort) => {
    setCommentSort(value)
    setCommentLimit(COMMENT_PAGE_SIZE)
  }

  const sortItems = Object.values(CommentSort).map((value) => ({
    icon: sortIcons[value],
    label: t(`commentSort.${value}`),
    isActive: value === commentSort,
    onClick: () => handleCommentSort(value),
  }))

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
      <div className={cx(style.head, onClose && style.closable, isHeadOnly && style.alone)}>
        <h3>
          {t('comment.title')}
          <span>{t('comment.count', { count: comments.length })}</span>
        </h3>
        <div className={style.head_right}>
          <ButtonCircle title={t('comment.write')} icon={<IconChat size="16" />} background="white" isPressed={isInput} className={style.tool} onClick={handleInput} />
          <div ref={sortRef} className={style.sort}>
            <ButtonCircle title={t('comment.sort')} icon={<IconSort size="16" type="down" />} background="white" isPressed={isSort} className={style.tool} onClick={handleSort} />
            <div className={style.sort_list}>
              <ActionList open={isSort} onClose={handleSortClose} size="s" triggerRef={sortRef} items={sortItems} />
            </div>
          </div>
          {onClose && <ButtonClose title={t('action.close')} size="l" onClick={onClose} />}
        </div>
      </div>
      <div className={cx(style.input, isInput && style.open)} onTransitionEnd={handleInputShown}>
        <div className={style.clip}>
          <CommentInput value={text} loading={loading} onChange={handleComment} onClick={handleMediaComment} onCancel={handleInputCancel} />
        </div>
      </div>
      {sortComments(comments, commentSort)
        .slice(0, commentLimit)
        .map((comment) => (
          <CommentContent key={comment.ulid} objectUlid={ulid} comment={comment} setFormState={setFormState} />
        ))}
      {comments.length > COMMENT_PAGE_SIZE && (
        <div className={style.more}>
          <ButtonMore name={commentRest > 0 ? t('comment.more') : t('action.close')} onClick={commentRest > 0 ? handleCommentMore : handleCommentClose} />
        </div>
      )}
    </section>
  )
}
