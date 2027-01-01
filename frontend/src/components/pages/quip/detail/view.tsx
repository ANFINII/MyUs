import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getQuips } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { metaTitle, pinQuips, QUIP_PAGE_SIZE, quipPoster } from 'utils/functions/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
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
  const [isMore, setIsMore] = useState<boolean>(initReplies.length === QUIP_PAGE_SIZE)
  const [quip, setQuip] = useState<QuipOut>(data)
  const [replies, setReplies] = useState<QuipOut[]>(initReplies)
  const [createdReplies, setCreatedReplies] = useState<QuipOut[]>([])
  const [deletedUlids, setDeletedUlids] = useState<string[]>([])

  const fetched = [...replies, ...createdReplies]
  const missing = target && !fetched.some((r) => r.ulid === target.ulid) ? [target] : []
  const items = [...fetched, ...missing].filter((r) => !deletedUlids.includes(r.ulid))

  const handleBack = () => (router.canGoBack() ? router.back() : router.push('/quip'))
  const handleDeleted = () => router.push('/quip')
  const handleReply = (reply: QuipOut) => setCreatedReplies([...createdReplies, reply])
  const handlePin = (pinnedAt?: Date) => setQuip(pinQuips([quip], quip.ulid, pinnedAt)[0] ?? quip)
  const handleDelete = (ulid: string) => setDeletedUlids([...deletedUlids, ulid])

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
    <Main title="Quip" metaTitle={metaTitle(data.text.replace(/\s+/g, ' ').slice(0, 30), quipPoster(data).name)} size="m" isHeader={false}>
      <div className={style.page}>
        <div className={style.main}>
          <div className={style.quip}>
            <QuipHeader title="Quip" href="/quip" onBack={handleBack} />
            <QuipItem isDetail quip={quip} replyCount={quip.replyCount + createdReplies.length - deletedUlids.length} onPin={handlePin} onReply={handleReply} onDelete={handleDeleted} />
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
