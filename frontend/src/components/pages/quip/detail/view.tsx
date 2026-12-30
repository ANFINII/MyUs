import { ChangeEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getQuips, postQuip } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { metaTitle, pinQuips, QUIP_PAGE_SIZE } from 'utils/functions/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import CommentInput from 'components/widgets/Comment/Input'
import QuipHeader from 'components/widgets/Quip/Header'
import QuipItem from 'components/widgets/Quip/Item'
import QuipTrend from 'components/widgets/Quip/Trend'
import style from '../Quip.module.scss'

interface Props {
  data: QuipOut
  replies: QuipOut[]
  target?: QuipOut
}

export default function QuipDetail(props: Props): React.JSX.Element {
  const { data, replies: initReplies, target } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const { loading: isSending, handleLoading: handleSending } = useLoading()
  const [isMore, setIsMore] = useState<boolean>(initReplies.length === QUIP_PAGE_SIZE)
  const [text, setText] = useState<string>('')
  const [quip, setQuip] = useState<QuipOut>(data)
  const [replies, setReplies] = useState<QuipOut[]>(initReplies)
  const [createdReplies, setCreatedReplies] = useState<QuipOut[]>([])
  const [deletedUlids, setDeletedUlids] = useState<string[]>([])

  const fetched = [...replies, ...createdReplies]
  const missing = target && !fetched.some((r) => r.ulid === target.ulid) ? [target] : []
  const items = [...fetched, ...missing].filter((r) => !deletedUlids.includes(r.ulid))

  const handleBack = () => router.push('/quip')
  const handleText = (e: ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)
  const handleCancel = () => setText('')
  const handlePin = (pinnedAt?: Date) => setQuip(pinQuips([quip], quip.ulid, pinnedAt)[0] ?? quip)
  const handleDelete = (ulid: string) => setDeletedUlids([...deletedUlids, ulid])

  const handleReply = async () => {
    handleSending(true)
    const ret = await postQuip({ channelUlid: '', parentUlid: quip.ulid, text })
    handleSending(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Post), true)
    setCreatedReplies([...createdReplies, ret.value])
    setText('')
  }

  const handleMore = async () => {
    handleLoading(true)
    const ret = await getQuips({ parent: quip.ulid, limit: QUIP_PAGE_SIZE, offset: replies.filter((r) => !deletedUlids.includes(r.ulid)).length })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    const next = ret.value.filter((item) => !fetched.some((r) => r.ulid === item.ulid))
    setReplies([...replies, ...next])
    setIsMore(ret.value.length === QUIP_PAGE_SIZE)
  }

  return (
    <Main title="Quip" metaTitle={metaTitle(data.text.replace(/\s+/g, ' ').slice(0, 30), data.author.nickname)} size="m" isHeader={false}>
      <div className={style.page}>
        <div className={style.main}>
          <div className={style.quip}>
            <QuipHeader title="Quip" href="/quip" />
            <QuipItem quip={quip} replyCount={quip.replyCount + createdReplies.length - deletedUlids.length} onPin={handlePin} onDelete={handleBack} />
            <div className={style.reply_input}>
              <CommentInput value={text} loading={isSending} placeholder={t('quip.reply.placeholder')} loginPlaceholder={t('quip.reply.loginRequired')} submitName={t('quip.reply.submit')} onChange={handleText} onClick={handleReply} onCancel={handleCancel} />
            </div>
            {items.map((reply) => (
              <QuipItem key={reply.ulid} quip={reply} isParentAuthor={user.isActive && quip.author.ulid === user.ulid} onDelete={handleDelete} />
            ))}
          </div>
          {isMore && (
            <div className={style.more}>
              <Button name={t('quip.more')} loading={loading} onClick={handleMore} />
            </div>
          )}
        </div>
        <QuipTrend className={style.side} />
      </div>
    </Main>
  )
}
