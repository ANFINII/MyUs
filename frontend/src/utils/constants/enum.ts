export enum Fetch {
  Save = 'fetch.save',
  Delete = 'fetch.delete',
}

export enum FetchError {
  Error = 'fetchError.error',
  Get = 'fetchError.get',
  Post = 'fetchError.post',
  Put = 'fetchError.put',
  Delete = 'fetchError.delete',
}

export enum ErrorType {
  Unauthenticated = 'UNAUTHENTICATED',
  Forbidden = 'FORBIDDEN',
  NotFound = 'NOT_FOUND',
  Validation = 'VALIDATION',
  Internal = 'INTERNAL',
}

export enum GenderType {
  Male = 'Male',
  Female = 'Female',
  Secret = 'Secret',
}

export enum AgeGroup {
  Under18 = 'Under18',
  Age18 = 'Age18',
  Age25 = 'Age25',
  Age35 = 'Age35',
  Age45 = 'Age45',
  Over55 = 'Over55',
}

export enum AiProvider {
  Gemini = 'Gemini',
  OpenAI = 'OpenAI',
  Claude = 'Claude',
}

export enum AiBlogEditKind {
  Typo = 'Typo',
  Notation = 'Notation',
  Clarity = 'Clarity',
  Structure = 'Structure',
}

export enum AiBlogWriteMode {
  Append = 'Append',
  Replace = 'Replace',
}

export enum AiBlogFormatKind {
  Heading = 'Heading',
  List = 'List',
  Paragraph = 'Paragraph',
  Emphasis = 'Emphasis',
  Line = 'Line',
}

export enum AiBlogDesignMood {
  Calm = 'Calm',
  Bold = 'Bold',
  Soft = 'Soft',
}

export enum AiBlogDesignKind {
  LeftLine = 'LeftLine',
  HeadingLine = 'HeadingLine',
  Marker = 'Marker',
  Divider = 'Divider',
  Quote = 'Quote',
  TextColor = 'TextColor',
}

export enum BarColor {
  Blue = 'Blue',
  Cyan = 'Cyan',
  Red = 'Red',
  Purple = 'Purple',
  Pink = 'Pink',
  Orange = 'Orange',
  Green = 'Green',
  Yellow = 'Yellow',
  White = 'White',
  Aurora = 'Aurora',
  Midnight = 'Midnight',
}

export enum AudioBarColor {
  Aurora = 'Aurora',
  Midnight = 'Midnight',
  Blue = 'Blue',
  Cyan = 'Cyan',
  Red = 'Red',
  Purple = 'Purple',
  Pink = 'Pink',
  Orange = 'Orange',
  Green = 'Green',
  Yellow = 'Yellow',
  White = 'White',
}

export enum PlayerColor {
  Default = 'Default',
  Blue = 'Blue',
  Red = 'Red',
  Purple = 'Purple',
  Pink = 'Pink',
  Orange = 'Orange',
  Green = 'Green',
  Yellow = 'Yellow',
  Gold = 'Gold',
  White = 'White',
  Gray = 'Gray',
  Black = 'Black',
}

export enum ProductStatus {
  OnSale = 'OnSale',
  Stopped = 'Stopped',
}

export enum SaleStatus {
  Free = 'Free',
  OnSale = 'OnSale',
  Stopped = 'Stopped',
}

export enum Currency {
  Jpy = 'JPY',
  Usd = 'USD',
  Eur = 'EUR',
  Gbp = 'GBP',
  Cny = 'CNY',
  Krw = 'KRW',
}

export enum Country {
  Ae = 'AE',
  Ar = 'AR',
  As = 'AS',
  At = 'AT',
  Au = 'AU',
  Aw = 'AW',
  Az = 'AZ',
  Ba = 'BA',
  Bd = 'BD',
  Be = 'BE',
  Bg = 'BG',
  Bh = 'BH',
  Bm = 'BM',
  Bo = 'BO',
  Br = 'BR',
  By = 'BY',
  Ca = 'CA',
  Ch = 'CH',
  Cl = 'CL',
  Cn = 'CN',
  Co = 'CO',
  Cr = 'CR',
  Cy = 'CY',
  Cz = 'CZ',
  De = 'DE',
  Dk = 'DK',
  Do = 'DO',
  Dz = 'DZ',
  Ec = 'EC',
  Ee = 'EE',
  Eg = 'EG',
  Es = 'ES',
  Fi = 'FI',
  Fr = 'FR',
  Gb = 'GB',
  Ge = 'GE',
  Gf = 'GF',
  Gh = 'GH',
  Gp = 'GP',
  Gr = 'GR',
  Gt = 'GT',
  Gu = 'GU',
  Hk = 'HK',
  Hn = 'HN',
  Hr = 'HR',
  Hu = 'HU',
  Id = 'ID',
  Ie = 'IE',
  Il = 'IL',
  In = 'IN',
  Iq = 'IQ',
  Is = 'IS',
  It = 'IT',
  Jm = 'JM',
  Jo = 'JO',
  Jp = 'JP',
  Ke = 'KE',
  Kh = 'KH',
  Kr = 'KR',
  Kw = 'KW',
  Ky = 'KY',
  Kz = 'KZ',
  La = 'LA',
  Lb = 'LB',
  Li = 'LI',
  Lk = 'LK',
  Lt = 'LT',
  Lu = 'LU',
  Lv = 'LV',
  Ly = 'LY',
  Ma = 'MA',
  Mk = 'MK',
  Mp = 'MP',
  Mt = 'MT',
  Mx = 'MX',
  My = 'MY',
  Ng = 'NG',
  Ni = 'NI',
  Nl = 'NL',
  No = 'NO',
  Np = 'NP',
  Nz = 'NZ',
  Om = 'OM',
  Pa = 'PA',
  Pe = 'PE',
  Pf = 'PF',
  Pg = 'PG',
  Ph = 'PH',
  Pk = 'PK',
  Pl = 'PL',
  Pr = 'PR',
  Pt = 'PT',
  Py = 'PY',
  Qa = 'QA',
  Re = 'RE',
  Ro = 'RO',
  Rs = 'RS',
  Ru = 'RU',
  Sa = 'SA',
  Se = 'SE',
  Sg = 'SG',
  Si = 'SI',
  Sk = 'SK',
  Sn = 'SN',
  Sv = 'SV',
  Tc = 'TC',
  Th = 'TH',
  Tn = 'TN',
  Tr = 'TR',
  Tw = 'TW',
  Tz = 'TZ',
  Ua = 'UA',
  Ug = 'UG',
  Us = 'US',
  Uy = 'UY',
  Ve = 'VE',
  Vi = 'VI',
  Vn = 'VN',
  Ye = 'YE',
  Za = 'ZA',
  Zw = 'ZW',
}

export enum Locale {
  Ja = 'ja',
  En = 'en',
  Zh = 'zh',
  Ko = 'ko',
}

export enum MediaType {
  Video = 'Video',
  Audio = 'Audio',
  Blog = 'Blog',
  Comic = 'Comic',
  Picture = 'Picture',
  Chat = 'Chat',
}

export enum RankingPeriod {
  Weekly = 'Weekly',
  Monthly = 'Monthly',
  Yearly = 'Yearly',
}

export enum AnalyticsAiTarget {
  All = 'All',
  Media = 'Media',
  Compare = 'Compare',
}

export enum AnalyticsCompareMetric {
  View = 'View',
  Like = 'Like',
  Watch = 'Watch',
}

export enum AnalyticsPeriod {
  Week = '7',
  Month = '28',
  Quarter = '90',
  Year = '365',
}

export enum AnalyticsMetric {
  Impression = 'Impression',
  View = 'View',
  NewViewer = 'NewViewer',
  ReturningViewer = 'ReturningViewer',
  Watch = 'Watch',
  Like = 'Like',
  Unlike = 'Unlike',
  Comment = 'Comment',
  Subscribe = 'Subscribe',
  Unsubscribe = 'Unsubscribe',
  Follow = 'Follow',
  Unfollow = 'Unfollow',
}

export enum AnalyticsSource {
  Home = 'Home',
  Search = 'Search',
  Userpage = 'Userpage',
  Collection = 'Collection',
  Series = 'Series',
  Playlist = 'Playlist',
  WatchLater = 'WatchLater',
  Relation = 'Relation',
  Other = 'Other',
  External = 'External',
  Direct = 'Direct',
}

export enum MediaSort {
  Latest = 'Latest',
  Recommend = 'Recommend',
  Trending = 'Trending',
}

export enum MediaPeriod {
  Today = 'Today',
  Week = 'Week',
  Month = 'Month',
  Year = 'Year',
}

export enum MediaColumn {
  Title = 'Title',
  ViewCount = 'ViewCount',
  LikeCount = 'LikeCount',
  ThreadTotal = 'ThreadTotal',
  JoinedTotal = 'JoinedTotal',
  EndsOn = 'EndsOn',
  IsPublished = 'IsPublished',
  PublishedAt = 'PublishedAt',
}

export enum CommentSort {
  Popular = 'Popular',
  Latest = 'Latest',
  Oldest = 'Oldest',
}

export enum FollowSort {
  Latest = 'Latest',
  Oldest = 'Oldest',
  FollowerCount = 'FollowerCount',
}

export enum QuipTab {
  Follow = 'follow',
  Trend = 'trend',
  New = 'new',
  Bookmark = 'bookmark',
}

export enum UserpageTab {
  Info = 'info',
  Posts = 'posts',
  Quip = 'quip',
  Series = 'series',
  Playlist = 'playlist',
  Advertise = 'advertise',
}

export enum EncodeStatus {
  Encoding = 'Encoding',
  Upgrading = 'Upgrading',
  Done = 'Done',
  Failed = 'Failed',
  LowBitRate = 'LowBitRate',
}

export enum VideoType {
  Normal = 'Normal',
  Live = 'Live',
  Short = 'Short',
}

export enum LiveStatus {
  Scheduled = 'Scheduled',
  Live = 'Live',
  Ended = 'Ended',
}

export enum LiveStopReason {
  None = '',
  Limit = 'Limit',
  Resolution = 'Resolution',
  Plan = 'Plan',
  Admin = 'Admin',
}

export enum MediaPath {
  Video = 'video',
  Audio = 'audio',
  Blog = 'blog',
  Comic = 'comic',
  Picture = 'picture',
  Chat = 'chat',
}

export enum NotificationType {
  Video = 'Video',
  Audio = 'Audio',
  Blog = 'Blog',
  Comic = 'Comic',
  Picture = 'Picture',
  Chat = 'Chat',
  Follow = 'Follow',
  Like = 'Like',
  Reply = 'Reply',
  Views = 'Views',
  Extend = 'Extend',
  Relation = 'Relation',
  Mention = 'Mention',
  Expire = 'Expire',
  PriceUp = 'PriceUp',
  PriceDown = 'PriceDown',
  Repost = 'Repost',
}

export enum NotificationObjectType {
  Video = 'Video',
  Audio = 'Audio',
  Blog = 'Blog',
  Comic = 'Comic',
  Picture = 'Picture',
  Chat = 'Chat',
  Follow = 'Follow',
  Comment = 'Comment',
  Message = 'Message',
  Price = 'Price',
}

export enum AdType {
  All = 'All',
  One = 'One',
}

export enum AdStatus {
  Pending = 'Pending',
  Active = 'Active',
  Canceled = 'Canceled',
}

export enum AdFormat {
  Image = 'Image',
  Video = 'Video',
}

export enum AdGender {
  All = 'All',
  Male = 'Male',
  Female = 'Female',
}

export enum AdShareStatus {
  Disabled = 'Disabled',
  Enabled = 'Enabled',
  Stopped = 'Stopped',
}

export enum AdLogType {
  Play = 'Play',
  Click = 'Click',
}

export enum AdLogSource {
  Video = 'Video',
  Aside = 'Aside',
}

export enum Region {
  Tohoku = 'Tohoku',
  Kanto = 'Kanto',
  Chubu = 'Chubu',
  Kinki = 'Kinki',
  Chugoku = 'Chugoku',
  Shikoku = 'Shikoku',
  Kyushu = 'Kyushu',
  Overseas = 'Overseas',
}

export enum CommentType {
  Video = 'Video',
  Audio = 'Audio',
  Blog = 'Blog',
  Comic = 'Comic',
  Picture = 'Picture',
}

export enum WsCommand {
  CreateNotification = 'create_notification',
  CreateMessage = 'create_message',
  CreateReplyMessage = 'create_reply_message',
  UpdateMessage = 'update_message',
  DeleteMessage = 'delete_message',
  ToggleReaction = 'toggle_reaction',
  UpdatePoll = 'update_poll',
  CreateComment = 'create_comment',
}

export enum ReactionEmoji {
  ThumbsUp = 'ThumbsUp',
  Clap = 'Clap',
  Hands = 'Hands',
  Pray = 'Pray',
  Ok = 'Ok',
  Muscle = 'Muscle',
  Heart = 'Heart',
  Party = 'Party',
  Fire = 'Fire',
  Sparkles = 'Sparkles',
  Hundred = 'Hundred',
  Eyes = 'Eyes',
  Laugh = 'Laugh',
  Surprise = 'Surprise',
  HeartEyes = 'HeartEyes',
  Pleading = 'Pleading',
  Cry = 'Cry',
  Thinking = 'Thinking',
}

export enum SoundMode {
  Off = 'Off',
  Mention = 'Mention',
  Notification = 'Notification',
  All = 'All',
}
