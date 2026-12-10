import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { getChannels } from 'api/internal/channel'
import { getQuips, getQuipsByTab } from 'api/internal/quip'
import { ChannelOut } from 'api/schema/channel'
import { QuipOut } from 'api/schema/quip'
import { FetchError, QuipTab } from 'utils/constants/enum'
import { QUIP_PAGE_SIZE } from 'utils/functions/common'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Button from 'components/parts/Button'
import IconArrow from 'components/parts/Icon/Arrow'
import IconPlus from 'components/parts/Icon/Plus'
import Link from 'components/parts/Link'
import Tabs from 'components/parts/Tabs'
import QuipCreateModal from 'components/widgets/Modal/QuipCreate'
import QuipItem from 'components/widgets/Quip/Item'
import QuipTrend from 'components/widgets/Quip/Trend'
import style from './Quip.module.scss'

interface Props {
  data: QuipOut[]
  tab: QuipTab
  hashtag: string
}

export default function Quips(props: Props): React.JSX.Element {
  const { data, tab, hashtag } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isMore, setIsMore] = useState<boolean>(data.length === QUIP_PAGE_SIZE)
  const [channels, setChannels] = useState<ChannelOut[]>([])
  const [quips, setQuips] = useState<QuipOut[]>(data)

  const tabItems = [
    ...(user.isActive ? [{ key: QuipTab.Follow, label: t('quip.tab.follow') }] : []),
    { key: QuipTab.Trend, label: t('quip.tab.trend') },
    { key: QuipTab.New, label: t('quip.tab.new') },
  ]

  const handleTab = (key: QuipTab) => router.push({ pathname: '/quip', query: { tab: key } })
  const handleModal = async () => {
    if (!isModal && channels.length === 0) {
      const ret = await getChannels()
      if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
      setChannels(ret.value.filter((c) => !c.archivedAt))
    }
    setIsModal(!isModal)
  }

  const handleCreate = (quip: QuipOut) => {
    setQuips([quip, ...quips])
    setIsModal(false)
  }

  const handleDelete = (ulid: string) => setQuips(quips.filter((q) => q.ulid !== ulid))

  const handleMore = async () => {
    handleLoading(true)
    const params = { limit: QUIP_PAGE_SIZE, offset: quips.length }
    const ret = hashtag ? await getQuips({ hashtag, ...params }) : await getQuipsByTab(tab, params)
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    const items = ret.value.filter((item) => !quips.some((q) => q.ulid === item.ulid))
    setQuips([...quips, ...items])
    setIsMore(ret.value.length === QUIP_PAGE_SIZE)
  }

  return (
    <Main title="Quip" size="m" isHeader={false}>
      <div className={style.page}>
        <div className={style.main}>
          <div className={style.quip}>
            {hashtag ? (
              <div className={style.header}>
                <Link href="/quip" className={style.back}>
                  <IconArrow size="18" type="left" />
                </Link>
                <h1 className={style.title}>#{hashtag}</h1>
              </div>
            ) : (
              <Tabs items={tabItems} selected={tab} className={style.tabs} onSelect={handleTab} />
            )}
            {quips.length === 0 && <p className={style.empty}>{t('quip.empty')}</p>}
            {quips.map((quip) => (
              <QuipItem key={quip.ulid} quip={quip} onDelete={handleDelete} />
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
      {user.isActive && (
        <button type="button" className={style.fab} aria-label={t('quip.submit')} onClick={handleModal}>
          <IconPlus size="20" />
          <span className={style.label}>{t('quip.submit')}</span>
        </button>
      )}
      <QuipCreateModal open={isModal} channels={channels} onClose={handleModal} onCreate={handleCreate} />
    </Main>
  )
}
