import { MouseEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackUserpageEvent } from 'lib/gtag'
import { Advertise } from 'types/internal/advertise'
import { Channel, SubscribeOut } from 'types/internal/channel'
import { Search } from 'types/internal/media/output'
import { Playlist } from 'types/internal/playlist'
import { Series } from 'types/internal/series'
import { FollowOut } from 'types/internal/user'
import { UserpageMedia, UserpageOut } from 'types/internal/userpage'
import { MediaType, UserpageTab } from 'utils/constants/enum'
import { mediaCount } from 'utils/functions/common'
import cx from 'utils/functions/cx'
import { toDate } from 'utils/functions/datetime'
import { useRouter } from 'components/hooks/useRouter'
import { useSearch } from 'components/hooks/useSearch'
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
import FollowButton from 'components/widgets/Button/Follow'
import SubscribeButton from 'components/widgets/Button/Subscribe'
import AdvertiseCard from 'components/widgets/Card/Advertise'
import CardIndexList from 'components/widgets/Card/IndexList'
import CardList from 'components/widgets/Card/List'
import MediaIndexList from 'components/widgets/Card/MediaIndexList'
import PlaylistCard from 'components/widgets/Card/Playlist'
import SeriesCard from 'components/widgets/Card/Series'
import MediaDescription from 'components/widgets/Media/Description'
import MembershipButton from 'components/widgets/MembershipButton'
import Empty from 'components/widgets/Status/Empty'
import style from './Userpage.module.scss'

interface Props {
  userpage: UserpageOut
  ulid: string
  channelUlid: string
  media: UserpageMedia
  series: Series[]
  playlists: Playlist[]
  advertises: Advertise[]
}

export default function Userpage(props: Props): React.JSX.Element {
  const { userpage, ulid, channelUlid, media, series, playlists, advertises } = props
  const { avatar, banner, nickname, email, bio, joinedAt, channels } = userpage

  const router = useRouter()
  const { t, i18n } = useTranslation()
  const { user } = useUser()
  const search = useSearch(mediaCount(media))
  const [isBioView, setIsBioView] = useState<boolean>(false)
  const [isDescriptionView, setIsDescriptionView] = useState<boolean>(false)
  const [isFollow, setIsFollow] = useState<boolean>(userpage.isFollow)
  const [followerCount, setFollowerCount] = useState<number>(userpage.followerCount)
  const [userChannels, setUserChannels] = useState<Channel[]>(channels)
  const [subscribeChannelUlids, setSubscribeChannelUlids] = useState<string[]>(userpage.subscribeChannelUlids)

  const isSelf = user.isActive && user.nickname === nickname
  const selectedTab = Object.values(UserpageTab).find((value) => value === router.query.tab) ?? (search.name ? UserpageTab.Posts : UserpageTab.Info)
  const formattedDate = toDate(joinedAt).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' })
  const selectedChannel = userChannels.find((c) => c.ulid === channelUlid)
  const isSubscribe = !!selectedChannel && subscribeChannelUlids.includes(selectedChannel.ulid)
  const seriesGroups = Object.values(MediaType)
    .map((mediaType) => ({ mediaType, items: series.filter((s) => s.mediaType === mediaType) }))
    .filter((group) => group.items.length > 0)

  const tabItems = [
    { key: UserpageTab.Info, label: t('media.userpage.info'), icon: <IconInfo size="18" type="line" /> },
    { key: UserpageTab.Posts, label: t('media.userpage.posts'), icon: <IconGrid size="18" /> },
    { key: UserpageTab.Series, label: t('media.userpage.series'), icon: <IconList size="18" /> },
    { key: UserpageTab.Playlist, label: t('media.userpage.playlist'), icon: <IconPlaylist size="18" /> },
    { key: UserpageTab.Advertise, label: t('media.userpage.advertise'), icon: <IconAdvertise size="18" /> },
  ]

  const tabSearch: Record<UserpageTab, Search | undefined> = {
    [UserpageTab.Info]: undefined,
    [UserpageTab.Posts]: search,
    [UserpageTab.Series]: undefined,
    [UserpageTab.Playlist]: undefined,
    [UserpageTab.Advertise]: { ...search, count: advertises.length },
  }

  const handleBioView = () => setIsBioView(!isBioView)

  const handleDescriptionView = () => setIsDescriptionView(!isDescriptionView)

  const handleFollow = (data: FollowOut) => {
    setIsFollow(data.isFollow)
    setFollowerCount(data.followerCount)
    trackUserpageEvent(data.isFollow ? 'follow' : 'unfollow', { contentType: 'user', itemId: ulid })
  }

  const handleSubscribe = (data: SubscribeOut) => {
    if (!selectedChannel) return
    setSubscribeChannelUlids((prev) => (data.isSubscribe ? [...prev, selectedChannel.ulid] : prev.filter((u) => u !== selectedChannel.ulid)))
    setUserChannels((prev) => prev.map((c) => (c.ulid === selectedChannel.ulid ? { ...c, subscriberCount: data.subscriberCount } : c)))
    trackUserpageEvent(data.isSubscribe ? 'subscribe' : 'unsubscribe', { contentType: 'channel', itemId: selectedChannel.ulid })
  }

  const handleTab = (key: UserpageTab) => {
    router.replace({ pathname: `/userpage/${ulid}`, query: { search: router.query.search, channel: router.query.channel, tab: key } })
    trackUserpageEvent('select_content', { contentType: 'tab', itemId: key })
  }

  const handleContentClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!(e.target instanceof Element)) return
    const href = e.target.closest('a')?.getAttribute('href')
    if (!href) return
    trackUserpageEvent('select_content', { contentType: selectedTab, itemId: href })
  }

  const handleChannel = (value: string) => {
    trackUserpageEvent('select_content', { contentType: 'channel', itemId: value })
    router.replace({ pathname: `/userpage/${ulid}`, query: { channel: value, tab: router.query.tab } })
  }

  return (
    <Main metaTitle={`${nickname} - MyUs`} search={tabSearch[selectedTab]}>
      <div className={style.userpage}>
        <figure className={style.banner}>
          <ExImage src={banner} title={nickname} />
        </figure>

        <div className={style.profile}>
          <ExImage src={avatar} title={nickname} className={style.avatar} />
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
              <h2>{t('media.userpage.channelInfo')}</h2>
              {selectedChannel && (
                <div className={style.channel_info}>
                  <ExImage src={selectedChannel.avatar} title={selectedChannel.name} className={style.channel_info_avatar} />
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
                    <MembershipButton channelUlid={selectedChannel.ulid} isSelf={isSelf} />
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

        {selectedTab === UserpageTab.Posts && <MediaIndexList media={media} />}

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
            <VStack gap="4">
              {advertises.map((item) => (
                <AdvertiseCard key={item.ulid} item={item} />
              ))}
            </VStack>
          ))}
      </div>
    </Main>
  )
}
