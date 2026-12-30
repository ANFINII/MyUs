import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { Search } from 'types/internal/search'
import { getQuips } from 'api/internal/quip'
import { AdvertiseOut } from 'api/schema/advertise'
import { ChannelOut } from 'api/schema/channel'
import { SubscribeOut } from 'api/schema/channel/subscribe'
import { PlaylistOut } from 'api/schema/media/collection/playlist'
import { SeriesOut } from 'api/schema/media/collection/series'
import { QuipOut } from 'api/schema/quip'
import { FollowOut } from 'api/schema/user/follow'
import { UserpageMediaOut, UserpageOut } from 'api/schema/user/userpage'
import { FetchError, MediaType, UserpageTab } from 'utils/constants/enum'
import { mediaCount, pinQuips, QUIP_PAGE_SIZE } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { toDate } from 'utils/functions/datetime'
import { useLoading } from 'components/hooks/useLoading'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import Avatar from 'components/parts/Avatar'
import Button from 'components/parts/Button'
import ExImage from 'components/parts/ExImage'
import IconAdvertise from 'components/parts/Icon/Advertise'
import IconGrid from 'components/parts/Icon/Grid'
import IconInfo from 'components/parts/Icon/Info'
import IconLayers from 'components/parts/Icon/Layers'
import IconPlaylist from 'components/parts/Icon/Playlist'
import IconQuip from 'components/parts/Icon/Quip'
import Tabs from 'components/parts/Tabs'
import FollowButton from 'components/widgets/Button/Follow'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import AdvertiseCard from 'components/widgets/Card/Advertise'
import CardIndexList from 'components/widgets/Card/IndexList'
import CardList from 'components/widgets/Card/List'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import PlaylistCard from 'components/widgets/Card/Playlist'
import SeriesCard from 'components/widgets/Card/Series'
import LimitedMark from 'components/widgets/LimitedMark'
import MediaDescription from 'components/widgets/Media/Description'
import MembershipButton from 'components/widgets/MembershipButton'
import QuipItem from 'components/widgets/Quip/Item'
import Empty from 'components/widgets/Status/Empty'
import style from './Userpage.module.scss'

interface Props {
  userpage: UserpageOut
  ulid: string
  channelUlid: string
  media: UserpageMediaOut
  quips: QuipOut[]
  series: SeriesOut[]
  playlists: PlaylistOut[]
  advertises: AdvertiseOut[]
}

export default function Userpage(props: Props): React.JSX.Element {
  const { userpage, ulid, channelUlid, media, quips, series, playlists, advertises } = props
  const { avatar, banner, email, nickname, bio, joinedAt, channels } = userpage

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { handleToast } = useToast()
  const { loading, handleLoading } = useLoading()
  const search = useSearch(mediaCount(media))
  const [isQuipEnd, setIsQuipEnd] = useState<boolean>(false)
  const [isBioView, setIsBioView] = useState<boolean>(false)
  const [isDescriptionView, setIsDescriptionView] = useState<boolean>(false)
  const [isLimitedOnly, setIsLimitedOnly] = useState<boolean>(false)
  const [isFollow, setIsFollow] = useState<boolean>(userpage.isFollow)
  const [followerCount, setFollowerCount] = useState<number>(userpage.followerCount)
  const [deletedQuipUlids, setDeletedQuipUlids] = useState<string[]>([])
  const [moreQuips, setMoreQuips] = useState<QuipOut[]>([])
  const [pin, setPin] = useState<{ ulid: string; pinnedAt?: Date }>()
  const [userChannels, setUserChannels] = useState<ChannelOut[]>(channels)
  const [subscribeChannelUlids, setSubscribeChannelUlids] = useState<string[]>(userpage.subscribeChannelUlids)

  const isSelf = user.isActive && user.nickname === nickname
  const selectedTab = Object.values(UserpageTab).find((value) => value === router.query.tab) ?? (search.name ? UserpageTab.Posts : UserpageTab.Info)
  const formattedDate = toDate(joinedAt).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' })
  const selectedChannel = userChannels.find((c) => c.ulid === channelUlid)
  const limitedCount = [...media.videos, ...media.audios, ...media.blogs, ...media.comics, ...media.pictures, ...media.chats].filter((item) => item.isLimited).length

  const limitedMedia = {
    videos: media.videos.filter((item) => item.isLimited),
    audios: media.audios.filter((item) => item.isLimited),
    blogs: media.blogs.filter((item) => item.isLimited),
    comics: media.comics.filter((item) => item.isLimited),
    pictures: media.pictures.filter((item) => item.isLimited),
    chats: media.chats.filter((item) => item.isLimited),
  }

  const isSubscribe = !!selectedChannel && subscribeChannelUlids.includes(selectedChannel.ulid)

  const seriesGroups = Object.values(MediaType)
    .map((mediaType) => ({ mediaType, items: series.filter((s) => s.mediaType === mediaType) }))
    .filter((group) => group.items.length > 0)

  const tabItems = [
    { key: UserpageTab.Info, label: t('media.userpage.info'), icon: <IconInfo size="18" /> },
    { key: UserpageTab.Posts, label: t('media.posts'), icon: <IconGrid size="18" /> },
    { key: UserpageTab.Quip, label: t('media.userpage.quip'), icon: <IconQuip size="18" /> },
    { key: UserpageTab.Series, label: t('media.userpage.series'), icon: <IconLayers size="18" /> },
    { key: UserpageTab.Playlist, label: t('media.userpage.playlist'), icon: <IconPlaylist size="18" /> },
    { key: UserpageTab.Advertise, label: t('media.userpage.advertise'), icon: <IconAdvertise size="18" /> },
  ]

  const tabSearch: Record<UserpageTab, Search | undefined> = {
    [UserpageTab.Info]: undefined,
    [UserpageTab.Posts]: search,
    [UserpageTab.Quip]: undefined,
    [UserpageTab.Series]: undefined,
    [UserpageTab.Playlist]: undefined,
    [UserpageTab.Advertise]: { ...search, count: advertises.length },
  }

  const handleBioView = () => setIsBioView(!isBioView)
  const handleDescriptionView = () => setIsDescriptionView(!isDescriptionView)
  const handleQuipDelete = (quipUlid: string) => setDeletedQuipUlids([...deletedQuipUlids, quipUlid])

  const handleQuipPin = (quipUlid: string) => (pinnedAt?: Date) => setPin({ ulid: quipUlid, pinnedAt })

  const handleFollow = (data: FollowOut) => {
    setIsFollow(data.isFollow)
    setFollowerCount(data.followerCount)
  }

  const handleSubscribe = (data: SubscribeOut) => {
    if (!selectedChannel) return
    setSubscribeChannelUlids((prev) => (data.isSubscribe ? [...prev, selectedChannel.ulid] : prev.filter((u) => u !== selectedChannel.ulid)))
    setUserChannels((prev) => prev.map((c) => (c.ulid === selectedChannel.ulid ? { ...c, subscriberCount: data.subscriberCount } : c)))
  }

  const handleTab = (key: UserpageTab) => {
    router.replace({ pathname: `/userpage/${ulid}`, query: { search: router.query.search, channel: router.query.channel, tab: key } })
  }

  const handleLimitedOnly = () => {
    if (selectedTab !== UserpageTab.Posts) {
      setIsLimitedOnly(true)
      handleTab(UserpageTab.Posts)
      return
    }
    setIsLimitedOnly(!isLimitedOnly)
  }

  const listedQuips = [...quips, ...moreQuips].filter((q) => !deletedQuipUlids.includes(q.ulid))
  const quipItems = pin ? pinQuips(listedQuips, pin.ulid, pin.pinnedAt) : listedQuips
  const isQuipMore = !isQuipEnd && quips.length >= QUIP_PAGE_SIZE

  const handleQuipMore = async () => {
    handleLoading(true)
    const ret = await getQuips({ author: ulid, limit: QUIP_PAGE_SIZE, offset: quips.length + moreQuips.length })
    handleLoading(false)
    if (ret.isErr()) return handleToast(errorMessage(ret.error, FetchError.Get), true)
    const items = ret.value.filter((item) => !quipItems.some((q) => q.ulid === item.ulid))
    setMoreQuips([...moreQuips, ...items])
    setIsQuipEnd(ret.value.length < QUIP_PAGE_SIZE)
  }

  const handleChannel = (value: string) => {
    router.replace({ pathname: `/userpage/${ulid}`, query: { channel: value, tab: router.query.tab } })
  }

  return (
    <Main metaTitle={nickname} search={tabSearch[selectedTab]}>
      <div className={style.userpage}>
        <figure className={style.banner}>
          <ExImage src={banner} title={nickname} />
        </figure>

        <div className={style.profile}>
          <Avatar src={avatar} title={nickname} size="80" className={style.avatar} />
          <div>
            <p className={style.nickname} title={nickname}>
              {nickname}
            </p>
            <div className={style.count}>
              <span>{t('media.userpage.follower', { count: followerCount })}</span>
              <span>{t('media.userpage.followee', { count: userpage.followeeCount })}</span>
            </div>
          </div>
          <span className={style.follow_button}>
            <FollowButton
              isFollow={isFollow}
              disabled={isSelf || !user.isActive}
              ulid={ulid}
              avatar={avatar}
              nickname={nickname}
              followerCount={followerCount}
              onFollow={handleFollow}
            />
          </span>
        </div>

        <div className={style.sticky}>
          <div className={style.channel_bar}>
            <span className={style.channel_label}>{t('media.userpage.channel')}</span>
            <div className={style.channels}>
              {channels.map((c) => (
                <a key={c.ulid} className={cx(c.ulid === channelUlid && style.active)} onClick={() => handleChannel(c.ulid)}>
                  <Avatar src={c.avatar} title={c.name} size="22" className={style.channel_avatar} />
                  {c.name}
                </a>
              ))}
            </div>
            {limitedCount > 0 && (
              <Button
                name={t('membership.limited')}
                color={isLimitedOnly && selectedTab === UserpageTab.Posts ? 'gold' : 'white'}
                size="s"
                className={style.limited_button}
                onClick={handleLimitedOnly}
                icon={<LimitedMark />}
              />
            )}
          </div>
          <Tabs items={tabItems} selected={selectedTab} onSelect={handleTab} />
        </div>
      </div>

      <div>
        {selectedTab === UserpageTab.Info && (
          <div className={style.information}>
            <section className={style.info_card}>
              <h2>{t('media.userpage.ownerInfo')}</h2>
              <dl className={style.info_list}>
                <div>
                  <dt>{t('media.userpage.email')}</dt>
                  <dd>{email}</dd>
                </div>
                <div>
                  <dt>{t('media.userpage.joined')}</dt>
                  <dd>{formattedDate}</dd>
                </div>
              </dl>
              <div className={style.info_description}>
                <MediaDescription content={bio} isExpand={isBioView} title={t('media.userpage.bio')} onExpand={handleBioView} />
              </div>
            </section>

            <section className={style.info_card}>
              <div className={style.info_head}>
                <h2>{t('media.userpage.channelInfo')}</h2>
                {selectedChannel && <MembershipButton channel={selectedChannel} isSelf={isSelf} />}
              </div>
              {selectedChannel && (
                <div className={style.channel_info}>
                  <Avatar src={selectedChannel.avatar} title={selectedChannel.name} size="50" className={style.channel_info_avatar} />
                  <div className={style.channel_detail}>
                    <span className={style.channel_name}>{selectedChannel.name}</span>
                    <span className={style.channel_count}>{t('media.userpage.subscriber', { count: selectedChannel.subscriberCount })}</span>
                  </div>
                  <span className={style.subscribe_button}>
                    <SubscribeButton
                      isSubscribe={isSubscribe}
                      disabled={isSelf || !user.isActive}
                      count={selectedChannel.subscriberCount}
                      channel={selectedChannel}
                      onSubscribe={handleSubscribe}
                    />
                  </span>
                </div>
              )}
              <div className={style.info_description}>
                <MediaDescription
                  content={selectedChannel?.description ?? ''}
                  isExpand={isDescriptionView}
                  title={t('media.userpage.description')}
                  onExpand={handleDescriptionView}
                />
              </div>
            </section>
          </div>
        )}

        {selectedTab === UserpageTab.Posts && (
          <>
            <MediaIndexList media={isLimitedOnly ? limitedMedia : media} />
          </>
        )}

        {selectedTab === UserpageTab.Quip &&
          (quipItems.length === 0 ? (
            <Empty content={t('media.userpage.quipEmpty')} />
          ) : (
            <div className={style.quips}>
              <div className={style.quip_list}>
                {quipItems.map((quip) => (
                  <QuipItem key={quip.ulid} quip={quip} isPinnedShown onPin={handleQuipPin(quip.ulid)} onDelete={handleQuipDelete} />
                ))}
              </div>
              {isQuipMore && (
                <div className={style.quip_more}>
                  <Button name={t('quip.more')} loading={loading} onClick={handleQuipMore} />
                </div>
              )}
            </div>
          ))}

        {selectedTab === UserpageTab.Series &&
          (seriesGroups.length === 0 ? (
            <Empty content={t('media.userpage.seriesEmpty')} />
          ) : (
            seriesGroups.map(({ mediaType, items }) => (
              <CardIndexList key={mediaType} title={mediaType}>
                {items.map((item) => (
                  <SeriesCard key={item.ulid} item={item} />
                ))}
              </CardIndexList>
            ))
          ))}

        {selectedTab === UserpageTab.Playlist &&
          (playlists.length === 0 ? <Empty content={t('media.userpage.playlistEmpty')} /> : <CardList items={playlists} Content={PlaylistCard} />)}

        {selectedTab === UserpageTab.Advertise &&
          (advertises.length === 0 ? (
            <Empty content={t('media.userpage.adEmpty')} />
          ) : (
            <CardList items={advertises} Content={AdvertiseCard} />
          ))}
      </div>
    </Main>
  )
}
