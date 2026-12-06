import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getQuips } from 'api/internal/quip'
import { QuipOut } from 'api/schema/quip'
import { FetchError } from 'utils/constants/enum'
import { QUIP_PAGE_SIZE } from 'utils/functions/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import QuipCreateModal from 'components/widgets/Modal/QuipCreate'
import QuipItem from 'components/widgets/Quip/Item'
import style from '../Quip.module.scss'

interface Props {
  data: QuipOut
  replies: QuipOut[]
}

export default function QuipDetail(props: Props): React.JSX.Element {
  const { data, replies: initialReplies } = props
  const { ulid, parentUlid } = data

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isMore, setIsMore] = useState<boolean>(initialReplies.length === QUIP_PAGE_SIZE)
  const [createdCount, setCreatedCount] = useState<number>(0)
  const [replies, setReplies] = useState<QuipOut[]>(initialReplies)

  const isReply = !!parentUlid
  const handleModal = () => setIsModal(!isModal)
  const handleBack = () => router.push(parentUlid ? `/quip/${parentUlid}` : '/quip')

  const handleCreate = (quip: QuipOut) => {
    setReplies([...replies, quip])
    setCreatedCount(createdCount + 1)
    setIsModal(false)
  }

  const handleDelete = (deletedUlid: string) => {
    if (deletedUlid === ulid) {
      handleBack()
      return
    }
    setReplies(replies.filter((r) => r.ulid !== deletedUlid))
    setCreatedCount(createdCount - 1)
  }

  const handleMore = async () => {
    handleLoading(true)
    const ret = await getQuips({ parent: ulid, limit: QUIP_PAGE_SIZE, offset: replies.length })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    const items = ret.value.filter((item) => !replies.some((r) => r.ulid === item.ulid))
    setReplies([...replies, ...items])
    setIsMore(ret.value.length === QUIP_PAGE_SIZE)
  }

  return (
    <Main title="Quip" size="m">
      <div className={style.quip}>
        <div>
          <Button color="white" size="s" name={isReply ? t('quip.reply.back') : t('quip.back')} onClick={handleBack} />
        </div>
        <QuipItem quip={data} isReply={isReply} isDetail replyCount={data.replyCount + createdCount} onDelete={handleDelete} />
        {user.isActive && !isReply && (
          <div>
            <Button color="blue" size="s" name={t('quip.reply.submit')} onClick={handleModal} />
          </div>
        )}
        {!isReply && replies.length === 0 && <p className={style.empty}>{t('quip.reply.empty')}</p>}
        {replies.map((reply) => (
          <QuipItem key={reply.ulid} quip={reply} isReply onDelete={handleDelete} />
        ))}
        {isMore && (
          <div className={style.more}>
            <Button color="white" size="s" name={t('quip.more')} loading={loading} onClick={handleMore} />
          </div>
        )}
      </div>
      <QuipCreateModal open={isModal} parentUlid={ulid} onClose={handleModal} onCreate={handleCreate} />
    </Main>
  )
}
