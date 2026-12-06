import { AnalyticsSource } from 'utils/constants/enum'

const MEDIA_LIST = /^\/media\/(video|audio|blog|comic|picture|chat)\/?$/
const MEDIA_DETAIL = /^\/media\/[a-z]+\/[^/]+/
const SERIES = /^\/userpage\/series\//
const PLAYLIST = /^\/userpage\/playlist\//
const WATCH_LATER = /^\/menu\/watch-later/
const USERPAGE = /^\/userpage\/[^/]+\/?$/

let previous: { pathname: string; isSearch: boolean } | undefined

export const savePreviousLocation = (pathname: string, isSearch: boolean): void => {
  previous = { pathname, isSearch }
}

export const pathSource = (pathname: string, isSearch: boolean): AnalyticsSource => {
  if (pathname === '/' || MEDIA_LIST.test(pathname)) return isSearch ? AnalyticsSource.Search : AnalyticsSource.Home
  if (SERIES.test(pathname)) return AnalyticsSource.Series
  if (PLAYLIST.test(pathname)) return AnalyticsSource.Playlist
  if (WATCH_LATER.test(pathname)) return AnalyticsSource.WatchLater
  if (USERPAGE.test(pathname)) return AnalyticsSource.Userpage
  if (MEDIA_DETAIL.test(pathname)) return AnalyticsSource.Relation
  return AnalyticsSource.Other
}

export const viewSource = (): AnalyticsSource => {
  if (!previous) {
    if (document.referrer === '') return AnalyticsSource.Direct
    return new URL(document.referrer).host === window.location.host ? AnalyticsSource.Direct : AnalyticsSource.External
  }
  return pathSource(previous.pathname, previous.isSearch)
}

export const impressionSource = (): AnalyticsSource => {
  return pathSource(window.location.pathname, Boolean(new URLSearchParams(window.location.search).get('search')))
}
