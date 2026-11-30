import { QueryClient } from '@tanstack/react-query'
import { AsyncRouteComponent, createRootRouteWithContext, createRoute, lazyRouteComponent, ResolveParams } from '@tanstack/react-router'
import {
  blogLoader,
  blogsLoader,
  chatLoader,
  chatsLoader,
  chatThreadLoader,
  comicLoader,
  comicsLoader,
  followersLoader,
  followeesLoader,
  homeLoader,
  manageAdCreateLoader,
  manageAdLoader,
  manageAdsLoader,
  manageBlogCreateLoader,
  manageBlogLoader,
  manageBlogsLoader,
  manageChatLoader,
  manageChatsLoader,
  manageComicLoader,
  manageComicsLoader,
  manageCreateLoader,
  manageLoader,
  manageAudioLoader,
  manageAudiosLoader,
  managePictureLoader,
  managePicturesLoader,
  manageSeriesListLoader,
  manageSeriesLoader,
  manageVideoLoader,
  manageVideosLoader,
  audioLoader,
  audiosLoader,
  PageLoad,
  passwordResetLoader,
  pictureLoader,
  picturesLoader,
  seriesLoader,
  playlistLoader,
  playlistsLoader,
  relationChildrenLoader,
  settingMypageLoader,
  settingCustomLoader,
  settingNotificationLoader,
  settingPasswordLoader,
  settingPaymentLoader,
  settingProfileLoader,
  signupLoader,
  subscribeChannelsLoader,
  watchLaterVideosLoader,
  userpageLoader,
  videoLoader,
  videosLoader,
  withdrawalLoader,
} from 'lib/query/loaders'
import PageLayout from 'components/layout/PageLayout'

type PageImport = () => Promise<{ default: () => React.JSX.Element }>
type PageLoader<TPath extends string> = (load: PageLoad<ResolveParams<TPath>>) => Promise<unknown>

interface RouterContext {
  queryClient: QueryClient
}

const components = new Map<string, AsyncRouteComponent<unknown>>()
const rootRoute = createRootRouteWithContext<RouterContext>()({ component: PageLayout })

const lazyPage = (load: PageImport) => {
  const component = components.get(load.toString()) ?? lazyRouteComponent(load)
  components.set(load.toString(), component)
  return component
}

const page = <TPath extends string>(path: TPath, load: PageImport, loader?: PageLoader<TPath>, depKeys?: string[]) => {
  return createRoute({
    getParentRoute: () => rootRoute,
    path,
    component: lazyPage(load),
    loaderDeps: ({ search }) => (depKeys ? Object.fromEntries(Object.entries(search).filter(([key]) => depKeys.includes(key))) : search),
    loader: ({ context, params, deps }) => loader?.({ queryClient: context.queryClient, params: params as ResolveParams<TPath>, search: deps }),
  })
}

export const routeTree = rootRoute.addChildren([
  page('/', () => import('components/pages/home'), homeLoader),
  page('/userpage/$ulid', () => import('components/pages/userpage'), userpageLoader, ['search', 'channel']),
  page('/userpage/series/$ulid', () => import('components/pages/userpage/series'), seriesLoader),
  page('/userpage/playlist/$ulid', () => import('components/pages/userpage/playlist'), playlistLoader),
  page('/media/video', () => import('components/pages/media/video'), videosLoader),
  page('/media/video/$ulid', () => import('components/pages/media/video/detail'), videoLoader),
  page('/media/audio', () => import('components/pages/media/audio'), audiosLoader),
  page('/media/audio/$ulid', () => import('components/pages/media/audio/detail'), audioLoader),
  page('/media/blog', () => import('components/pages/media/blog'), blogsLoader),
  page('/media/blog/$ulid', () => import('components/pages/media/blog/detail'), blogLoader),
  page('/media/comic', () => import('components/pages/media/comic'), comicsLoader),
  page('/media/comic/$ulid', () => import('components/pages/media/comic/detail'), comicLoader),
  page('/media/picture', () => import('components/pages/media/picture'), picturesLoader),
  page('/media/picture/$ulid', () => import('components/pages/media/picture/detail'), pictureLoader),
  page('/media/chat', () => import('components/pages/media/chat'), chatsLoader),
  page('/media/chat/$ulid', () => import('components/pages/media/chat/detail'), chatLoader),
  page('/media/chat/$ulid/message/$focusUlid', () => import('components/pages/media/chat/detail'), chatThreadLoader),
  page('/media/chat/$ulid/thread/$messageUlid', () => import('components/pages/media/chat/detail'), chatThreadLoader),
  page('/media/chat/$ulid/thread/$messageUlid/$focusUlid', () => import('components/pages/media/chat/detail'), chatThreadLoader),
  page('/media/$type/$ulid/relation', () => import('components/pages/media/relation'), relationChildrenLoader),

  page('/menu/channel', () => import('components/pages/menu/channel'), subscribeChannelsLoader),
  page('/menu/watch-later', () => import('components/pages/menu/watch-later'), watchLaterVideosLoader),
  page('/menu/followee', () => import('components/pages/menu/followee'), followeesLoader),
  page('/menu/follower', () => import('components/pages/menu/follower'), followersLoader),
  page('/menu/overview', () => import('components/pages/menu/overview')),
  page('/menu/guide', () => import('components/pages/menu/guide')),
  page('/menu/userpolicy', () => import('components/pages/menu/userpolicy')),
  page('/menu/privacy', () => import('components/pages/menu/privacy')),
  page('/menu/commerce', () => import('components/pages/menu/commerce')),

  page('/account/login', () => import('components/pages/account/login')),
  page('/account/signup', () => import('components/pages/account/signup'), signupLoader),
  page('/account/signup/email', () => import('components/pages/account/signup/email')),
  page('/account/reset', () => import('components/pages/account/reset')),
  page('/account/reset/confirm', () => import('components/pages/account/reset/confirm'), passwordResetLoader),
  page('/account/reset/done', () => import('components/pages/account/reset/done')),
  page('/account/withdrawal', () => import('components/pages/account/withdrawal'), withdrawalLoader),
  page('/account/withdrawal/confirm', () => import('components/pages/account/withdrawal/confirm'), withdrawalLoader),

  page('/manage', () => import('components/pages/manage'), manageLoader),
  page('/manage/video', () => import('components/pages/manage/video'), manageVideosLoader),
  page('/manage/video/create', () => import('components/pages/manage/video/create'), manageCreateLoader),
  page('/manage/video/$ulid', () => import('components/pages/manage/video/edit'), manageVideoLoader),
  page('/manage/audio', () => import('components/pages/manage/audio'), manageAudiosLoader),
  page('/manage/audio/create', () => import('components/pages/manage/audio/create'), manageCreateLoader),
  page('/manage/audio/$ulid', () => import('components/pages/manage/audio/edit'), manageAudioLoader),
  page('/manage/blog', () => import('components/pages/manage/blog'), manageBlogsLoader),
  page('/manage/blog/create', () => import('components/pages/manage/blog/create'), manageBlogCreateLoader),
  page('/manage/blog/$ulid', () => import('components/pages/manage/blog/edit'), manageBlogLoader),
  page('/manage/comic', () => import('components/pages/manage/comic'), manageComicsLoader),
  page('/manage/comic/create', () => import('components/pages/manage/comic/create'), manageCreateLoader),
  page('/manage/comic/$ulid', () => import('components/pages/manage/comic/edit'), manageComicLoader),
  page('/manage/picture', () => import('components/pages/manage/picture'), managePicturesLoader),
  page('/manage/picture/create', () => import('components/pages/manage/picture/create'), manageCreateLoader),
  page('/manage/picture/$ulid', () => import('components/pages/manage/picture/edit'), managePictureLoader),
  page('/manage/chat', () => import('components/pages/manage/chat'), manageChatsLoader),
  page('/manage/chat/create', () => import('components/pages/manage/chat/create'), manageCreateLoader),
  page('/manage/chat/$ulid', () => import('components/pages/manage/chat/edit'), manageChatLoader),
  page('/manage/advertise', () => import('components/pages/manage/advertise'), manageAdsLoader),
  page('/manage/advertise/create', () => import('components/pages/manage/advertise/create'), manageAdCreateLoader),
  page('/manage/advertise/$ulid', () => import('components/pages/manage/advertise/edit'), manageAdLoader),
  page('/manage/series', () => import('components/pages/manage/series'), manageSeriesListLoader),
  page('/manage/series/$ulid', () => import('components/pages/manage/series/edit'), manageSeriesLoader),
  page('/manage/playlist', () => import('components/pages/manage/playlist'), playlistsLoader),
  page('/manage/playlist/$ulid', () => import('components/pages/manage/playlist/edit'), playlistLoader),

  page('/setting/profile', () => import('components/pages/setting/profile'), settingProfileLoader),
  page('/setting/profile/edit', () => import('components/pages/setting/profile/edit'), settingProfileLoader),
  page('/setting/mypage', () => import('components/pages/setting/mypage'), settingMypageLoader),
  page('/setting/mypage/edit', () => import('components/pages/setting/mypage/edit'), settingMypageLoader),
  page('/setting/mypage/channel/create', () => import('components/pages/setting/mypage/channel/create')),
  page('/setting/custom', () => import('components/pages/setting/custom'), settingCustomLoader),
  page('/setting/custom/edit', () => import('components/pages/setting/custom/edit'), settingCustomLoader),
  page('/setting/notification', () => import('components/pages/setting/notification'), settingNotificationLoader),
  page('/setting/password/change', () => import('components/pages/setting/password/change'), settingPasswordLoader),
  page('/setting/password/change-done', () => import('components/pages/setting/password/change-done'), settingPasswordLoader),
  page('/setting/payment', () => import('components/pages/setting/payment'), settingPaymentLoader),
  page('/setting/payment/change', () => import('components/pages/setting/payment/change'), settingPaymentLoader),
  page('/setting/payment/success', () => import('components/pages/setting/payment/success')),
  page('/setting/payment/cancel', () => import('components/pages/setting/payment/cancel')),
])
