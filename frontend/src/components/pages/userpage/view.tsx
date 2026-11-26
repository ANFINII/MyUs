import { MouseEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from 'lib/error'
import { trackUserPageEvent } from 'lib/gtag'
import { Advertise } from 'types/internal/advertise'
import { Channel } from 'types/internal/channel'
import { Search } from 'types/internal/media/output'
import { Playlist } from 'types/internal/playlist'
import { ChannelSeries } from 'types/internal/series'
import { UserPage, UserPageMedia } from 'types/internal/userpage'
import { postSubscribeChannel } from 'api/internal/channel'
import { postFollow } from 'api/internal/user'
import { FetchError, MediaType, UserPageTab } from 'utils/constants/enum'
import { mediaCount } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
import { useToast } from 'components/hooks/useToast'
import { useUser } from 'components/hooks/useUser'
import Main from 'components/layout/Main'
import ExImage from 'components/parts/ExImage'
import IconAdvertise from 'components/parts/Icon/Advertise'
import IconGrid from 'components/parts/Icon/Grid'
import IconInfo from 'components/parts/Icon/Info'
import IconList from 'components/parts/Icon/List'
import IconPlaylist from 'components/parts/Icon/Playlist'
import VStack from 'components/parts/Stack/Vertical'
import Tabs from 'components/parts/Tabs'
import AdvertiseCard from 'components/widgets/Card/Advertise'
import CardIndexList from 'components/widgets/Card/IndexList'
import CardList from 'components/widgets/Card/List'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import PlaylistCard from 'components/widgets/Card/Playlist'
import SeriesCard from 'components/widgets/Card/Series'
import FollowButton from 'components/widgets/FollowButton'
import MediaDescription from 'components/widgets/Media/Description'
import FollowDeleteModal from 'components/widgets/Modal/FollowDelete'
import SubscribeDeleteModal from 'components/widgets/Modal/SubscribeDelete'
import Empty from 'components/widgets/Status/Empty'
import SubscribeButton from 'components/widgets/SubscribeButton'
import style from './UserPage.module.scss'

interface Props {
  userPage: UserPage
  ulid: string
  channelUlid: string
  media: UserPageMedia
  series: ChannelSeries[]
  playlists: Playlist[]
  advertises: Advertise[]
}

export default function Userpage(props: Props): React.JSX.Element {
  const { userPage, ulid, channelUlid, media, series, playlists, advertises } = props
  const { avatar, banner, nickname, email, bio, dateJoined, channels } = userPage

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const { toast, handleToast } = useToast()
  const search = useSearch(mediaCount(media))
  const [isFollowModal, setIsFollowModal] = useState<boolean>(false)
  const [isSubscribeModal, setIsSubscribeModal] = useState<boolean>(false)
  const [isBioView, setIsBioView] = useState<boolean>(false)
  const [isDescriptionView, setIsDescriptionView] = useState<boolean>(false)
  const [isFollow, setIsFollow] = useState<boolean>(userPage.isFollow)
  const [followerCount, setFollowerCount] = useState<number>(userPage.followerCount)
  const [userChannels, setUserChannels] = useState<Channel[]>(channels)
  const [subscribeChannelUlids, setSubscribeChannelUlids] = useState<string[]>(userPage.subscribeChannelUlids)

  const isSelf = user.isActive && user.nickname === nickname
  const selectedTab = Object.values(UserPageTab).find((value) => value === router.query.tab) ?? (search.name ? UserPageTab.Posts : UserPageTab.Info)
  const formattedDate = new Date(dateJoined).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' })
  const selectedChannel = userChannels.find((c) => c.ulid === channelUlid)
  const isSubscribe = !!selectedChannel && subscribeChannelUlids.includes(selectedChannel.ulid)
  const seriesGroups = Object.values(MediaType)
    .map((mediaType) => ({ mediaType, items: series.filter((s) => s.mediaType === mediaType) }))
    .filter((group) => group.items.length > 0)

  const tabItems = [
    { key: UserPageTab.Info, label: t('media.userpage.info'), icon: <IconInfo size="18" type="line" /> },
    { key: UserPageTab.Posts, label: t('media.userpage.posts'), icon: <IconGrid size="18" /> },
    { key: UserPageTab.Series, label: t('media.userpage.series'), icon: <IconList size="18" /> },
    { key: UserPageTab.Playlist, label: t('media.userpage.playlist'), icon: <IconPlaylist size="18" /> },
    { key: UserPageTab.Advertise, label: t('media.userpage.advertise'), icon: <IconAdvertise size="18" /> },
  ]

  const tabSearch: Record<UserPageTab, Search | undefined> = {
    [UserPageTab.Info]: undefined,
    [UserPageTab.Posts]: search,
    [UserPageTab.Series]: undefined,
    [UserPageTab.Playlist]: undefined,
    [UserPageTab.Advertise]: { ...search, count: advertises.length },
  }

  const handleFollowModal = () => setIsFollowModal(!isFollowModal)

  const handleSubscribeModal = () => setIsSubscribeModal(!isSubscribeModal)

  const handleBioView = () => setIsBioView(!isBioView)

  const handleDescriptionView = () => setIsDescriptionView(!isDescriptionView)

  const handleFollow = async () => {
    if (isFollow && !isFollowModal) {
      handleFollowModal()
      return
    }
    const ret = await postFollow({ ulid, isFollow: !isFollow })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    setIsFollow(ret.value.isFollow)
    setFollowerCount(ret.value.followerCount)
    trackUserPageEvent(ret.value.isFollow ? 'follow' : 'unfollow', { contentType: 'user', itemId: ulid })
    if (isFollowModal) handleFollowModal()
  }

  const handleSubscribe = async () => {
    if (!selectedChannel) return
    const ret = await postSubscribeChannel({ channelUlid: selectedChannel.ulid, isSubscribe: !isSubscribe })
    if (ret.isErr()) {
      handleToast(errorMessage(ret.error, FetchError.Post), true)
      return
    }
    const data = ret.value
    setSubscribeChannelUlids((prev) => (data.isSubscribe ? [...prev, selectedChannel.ulid] : prev.filter((u) => u !== selectedChannel.ulid)))
    setUserChannels((prev) => prev.map((c) => (c.ulid === selectedChannel.ulid ? { ...c, count: data.count } : c)))
    trackUserPageEvent(data.isSubscribe ? 'subscribe' : 'unsubscribe', { contentType: 'channel', itemId: selectedChannel.ulid })
    if (isSubscribeModal) handleSubscribeModal()
    handleToast(data.isSubscribe ? t('subscribe.subscribedToast') : t('subscribe.unsubscribedToast'), false)
  }

  const handleTab = (key: UserPageTab) => {
    router.replace({ pathname: `/userpage/${ulid}`, query: { search: router.query.search, channel: router.query.channel, tab: key } })
    trackUserPageEvent('select_content', { contentType: 'tab', itemId: key })
  }

  const handleContentClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element)) return
    const href = e.target.closest('a')?.getAttribute('href')
    if (!href) return
    trackUserPageEvent('select_content', { contentType: selectedTab, itemId: href })
  }

  const handleChannel = (value: string) => {
    trackUserPageEvent('select_content', { contentType: 'channel', itemId: value })
    router.replace({ pathname: `/userpage/${ulid}`, query: { channel: value, tab: router.query.tab } })
  }

  return (
    <Main metaTitle={`${nickname} - MyUs`} search={tabSearch[selectedTab]} toast={toast}>
      <div className={style.userpage}>
        <figure className={style.banner}>
          <ExImage src={banner} title={nickname} />
        </figure>

        <div className={style.profile}>
          <ExImage src={avatar} title={nickname} className={style.avatar} />
          <div className={style.author_info}>
            <p className={style.nickname} title={nickname}>
              {nickname}
            </p>
            <div className={style.count}>
              <span>{t('media.userpage.follower', { count: followerCount })}</span>
              <span>{t('media.userpage.following', { count: userPage.followingCount })}</span>
            </div>
          </div>
          <span className={style.follow_button}>
            <FollowButton isFollow={isFollow} disabled={isSelf || !user.isActive} onClick={handleFollow} />
          </span>
        </div>

        <div className={style.sticky}>
          <div className={style.channel_bar}>
            <span className={style.channel_label}>{t('media.userpage.channel')}</span>
            <div className={style.channels}>
              {channels.map((c) => (
                <a key={c.ulid} className={cx(c.ulid === channelUlid && style.active)} onClick={() => handleChannel(c.ulid)}>
                  <ExImage src={c.avatar} title={c.name} className={style.channel_avatar} />
                  {c.name}
                </a>
              ))}
            </div>
          </div>
          <Tabs items={tabItems} selected={selectedTab} onSelect={handleTab} />
        </div>
      </div>

      <div onClick={handleContentClick}>
        {selectedTab === UserPageTab.Info && (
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
              <div className={style.info_header}>
                <h2>{t('media.userpage.channelInfo')}</h2>
                {selectedChannel && (
                  <span className={style.subscribe_button}>
                    <SubscribeButton isSubscribe={isSubscribe} disabled={isSelf || !user.isActive} onSubscribe={handleSubscribe} onModal={handleSubscribeModal} />
                  </span>
                )}
              </div>
              {selectedChannel && (
                <div className={style.channel_info}>
                  <ExImage src={selectedChannel.avatar} title={selectedChannel.name} className={style.channel_info_avatar} />
                  <div className={style.channel_detail}>
                    <span className={style.channel_name}>{selectedChannel.name}</span>
                    <span className={style.channel_count}>{t('media.userpage.subscriber', { count: selectedChannel.count })}</span>
                  </div>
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

        {selectedTab === UserPageTab.Posts && <MediaIndexList media={media} />}

        {selectedTab === UserPageTab.Series &&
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

        {selectedTab === UserPageTab.Playlist &&
          (playlists.length === 0 ? <Empty content={t('media.userpage.playlistEmpty')} /> : <CardList items={playlists} Content={PlaylistCard} />)}

        {selectedTab === UserPageTab.Advertise &&
          (advertises.length === 0 ? (
            <Empty content={t('media.userpage.advertiseEmpty')} />
          ) : (
            <VStack gap="4">
              {advertises.map((item) => (
                <AdvertiseCard key={item.ulid} item={item} />
              ))}
            </VStack>
          ))}
      </div>
      <FollowDeleteModal open={isFollowModal} onClose={handleFollowModal} onAction={handleFollow} avatar={avatar} ulid={ulid} nickname={nickname} followerCount={followerCount} />
      {selectedChannel && (
        <SubscribeDeleteModal open={isSubscribeModal} onClose={handleSubscribeModal} onAction={handleSubscribe} channel={selectedChannel} followerCount={selectedChannel.count} />
      )}
    </Main>
  )
}
