import { Locale } from 'utils/constants/enum'

const STRIPE_SUPPORT = 'https://support.stripe.com/questions'

export const guideLinks = {
  stripeStart: {
    [Locale.Ja]: `${STRIPE_SUPPORT}/getting-started-with-stripe-a-guide-for-users-in-japan?locale=ja-JP`,
    [Locale.En]: `${STRIPE_SUPPORT}/getting-started-with-stripe-a-guide-for-users-in-japan`,
  },
  stripeBank: {
    [Locale.Ja]: `${STRIPE_SUPPORT}/add-a-bank-account-for-payouts-in-japan?locale=ja-JP`,
    [Locale.En]: `${STRIPE_SUPPORT}/add-a-bank-account-for-payouts-in-japan`,
  },
  stripePostBank: {
    [Locale.Ja]: `${STRIPE_SUPPORT}/can-i-receive-payouts-to-japan-post-bank?locale=ja-JP`,
    [Locale.En]: `${STRIPE_SUPPORT}/can-i-receive-payouts-to-japan-post-bank`,
  },
  stripeDocument: {
    [Locale.Ja]: 'https://docs.stripe.com/acceptable-verification-documents?country=JP&locale=ja-JP',
    [Locale.En]: 'https://docs.stripe.com/acceptable-verification-documents?country=JP',
  },
  geminiKey: {
    [Locale.Ja]: 'https://aistudio.google.com/apikey',
    [Locale.En]: 'https://aistudio.google.com/apikey',
  },
  geminiKeyHelp: {
    [Locale.Ja]: 'https://ai.google.dev/gemini-api/docs/api-key?hl=ja',
    [Locale.En]: 'https://ai.google.dev/gemini-api/docs/api-key',
  },
  geminiBilling: {
    [Locale.Ja]: 'https://ai.google.dev/gemini-api/docs/billing?hl=ja',
    [Locale.En]: 'https://ai.google.dev/gemini-api/docs/billing',
  },
  openaiKey: {
    [Locale.Ja]: 'https://platform.openai.com/api-keys',
    [Locale.En]: 'https://platform.openai.com/api-keys',
  },
  openaiKeyHelp: {
    [Locale.Ja]: 'https://help.openai.com/ja-jp/articles/4936850-where-do-i-find-my-openai-api-key',
    [Locale.En]: 'https://help.openai.com/en/articles/4936850-where-do-i-find-my-openai-api-key',
  },
  openaiBilling: {
    [Locale.Ja]: 'https://platform.openai.com/settings/organization/billing/overview',
    [Locale.En]: 'https://platform.openai.com/settings/organization/billing/overview',
  },
  claudeKey: {
    [Locale.Ja]: 'https://platform.claude.com/keys/api-keys',
    [Locale.En]: 'https://platform.claude.com/keys/api-keys',
  },
  claudeKeyHelp: {
    [Locale.Ja]: 'https://platform.claude.com/docs/ja/get-api-key',
    [Locale.En]: 'https://platform.claude.com/docs/en/get-api-key',
  },
  claudeBilling: {
    [Locale.Ja]: 'https://support.claude.com/ja/articles/8977456-how-do-i-pay-for-my-claude-api-usage',
    [Locale.En]: 'https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage',
  },
} as const

export type GuideLinkKey = keyof typeof guideLinks

export const guideSections = [
  {
    key: 'feature',
    groups: [
      { key: 'user', pages: ['signup', 'login', 'profile', 'mypage', 'password', 'withdrawal'] },
      { key: 'setting', pages: ['custom', 'notification', 'aiConnect'] },
      { key: 'browse', pages: ['search', 'videoPlay', 'audioPlay', 'viewer', 'chatTalk', 'shortcut'] },
      { key: 'buy', pages: ['buy', 'membershipJoin', 'membershipLeave'] },
      { key: 'media', pages: ['video', 'audio', 'blog', 'comic', 'picture', 'chat'] },
      { key: 'collect', pages: ['channel', 'series', 'playlist'] },
      { key: 'connect', pages: ['follow', 'subscribe', 'comment', 'share', 'quip', 'related'] },
      { key: 'record', pages: ['notice', 'searchTag', 'watch'] },
    ],
  },
  {
    key: 'goal',
    groups: [
      { key: 'plan', pages: ['planCompare', 'planApply', 'planChange', 'planPayment', 'planCancel', 'planResume'] },
      { key: 'post', pages: ['firstPost', 'publish', 'hashtag', 'quickReference'] },
      { key: 'manage', pages: ['manageView', 'manageSearch', 'manageSort', 'manageEdit', 'encode', 'purchase'] },
      { key: 'analytics', pages: ['analytics', 'analyticsRange', 'analyticsAi'] },
      { key: 'sale', pages: ['sale', 'saleStop', 'earning'] },
      { key: 'membership', pages: ['membershipOpen', 'membershipLimited', 'membershipEdit'] },
      { key: 'advertise', pages: ['adShare', 'advertiseApply', 'advertiseOne'] },
    ],
  },
  {
    key: 'external',
    groups: [
      { key: 'stripe', pages: ['seller'] },
      { key: 'aiCompany', pages: ['gemini', 'openai', 'claude'] },
    ],
  },
] as const

export type GuideSectionKey = (typeof guideSections)[number]['key']
export type GuideGroupKey = (typeof guideSections)[number]['groups'][number]['key']
export type GuideKey = (typeof guideSections)[number]['groups'][number]['pages'][number]

export const guideNeeds: Partial<Record<GuideKey, Partial<Record<string, GuideKey>>>> = {
  chatTalk: { n1: 'signup' },
  buy: { n1: 'signup' },
  membershipJoin: { n1: 'signup' },
  aiConnect: { n1: 'gemini', n2: 'planCompare' },
  series: { n1: 'planCompare' },
  analytics: { n1: 'planCompare' },
  analyticsRange: { n1: 'planCompare' },
  analyticsAi: { n1: 'planCompare', n2: 'aiConnect' },
  sale: { n1: 'seller', n2: 'planCompare' },
  membershipOpen: { n1: 'seller', n3: 'planCompare' },
  membershipLimited: { n1: 'membershipOpen' },
  adShare: { n1: 'seller' },
  gemini: { n2: 'planCompare' },
  openai: { n2: 'planCompare' },
  claude: { n2: 'planCompare' },
}

export const guideStepLinks: Partial<Record<GuideKey, Partial<Record<string, readonly GuideLinkKey[]>>>> = {
  seller: { s1: ['stripeStart'], s7: ['stripeBank', 'stripePostBank'], s8: ['stripeDocument'] },
  gemini: { s1: ['geminiKey'], s2: ['geminiBilling'], s3: ['geminiKeyHelp'] },
  openai: { s1: ['openaiKey'], s2: ['openaiBilling'], s3: ['openaiKeyHelp'] },
  claude: { s1: ['claudeKey'], s2: ['claudeBilling'], s3: ['claudeKeyHelp'] },
}

export const guideStepShots: Partial<Record<GuideKey, Partial<Record<string, readonly string[]>>>> = {
  signup: { s1: ['signup_start'], s2: ['signup_email'], s4: ['signup_name', 'signup_birthday'] },
  login: { s1: ['login'] },
  password: { s2: ['password'] },
  withdrawal: { s3: ['withdrawal'] },
  search: { s3: ['search'] },
  videoPlay: { s3: ['video_play'] },
  audioPlay: { s2: ['audio_player'], s4: ['audio_playlist'] },
  viewer: { s4: ['viewer'] },
  chatTalk: { s4: ['chat_talk'] },
  buy: { s1: ['buy'], s2: ['buy_confirm'] },
  membershipJoin: { s1: ['membership_join'], s2: ['membership_confirm'] },
  membershipLeave: { s1: ['membership_member'], s2: ['membership_leave'] },
  channel: { s2: ['channel_create'] },
  series: { s2: ['series_new'], s4: ['series_edit'], s6: ['series_save'] },
  playlist: { s1: ['playlist_plus'], s2: ['playlist_add'] },
  follow: { s2: ['follow'] },
  subscribe: { s1: ['subscribe'] },
  comment: { s1: ['comment'] },
  share: { s1: ['share'] },
  quip: { s1: ['quip_header'], s2: ['quip_open'], s3: ['quip_create'] },
  related: { s2: ['related_select'], s3: ['related_edit'] },
  notice: { s1: ['notice'] },
  searchTag: { s1: ['search_tag'], s2: ['search_tag_edit'] },
  watch: { s1: ['watch_later'] },
  planApply: { s1: ['plan_apply_card'], s2: ['plan_apply'] },
  planChange: { s1: ['plan_change_card'], s2: ['plan_change'] },
  planPayment: { s1: ['plan_payment'] },
  planCancel: { s2: ['plan_cancel'] },
  planResume: { s1: ['plan_resume'] },
  sale: { s2: ['sale_price'], s5: ['sale_create'] },
  saleStop: { s2: ['sale_stop'], s3: ['sale_stop_save'] },
  advertiseApply: { s2: ['advertise_type'], s3: ['advertise_form'], s4: ['advertise_region'], s5: ['advertise_total', 'advertise_apply'] },
  advertiseOne: { s5: ['advertise_one'] },
}

export const guideNexts: Record<GuideKey, readonly GuideKey[]> = {
  signup: ['profile', 'mypage'],
  login: ['password', 'profile'],
  profile: ['mypage', 'custom'],
  mypage: ['firstPost', 'channel'],
  password: ['login'],
  withdrawal: ['planCancel'],
  custom: ['notification', 'aiConnect'],
  notification: ['notice'],
  aiConnect: ['analyticsAi'],
  search: ['searchTag', 'follow'],
  videoPlay: ['watch', 'shortcut'],
  audioPlay: ['playlist', 'buy'],
  viewer: ['buy', 'shortcut'],
  chatTalk: ['chat', 'notice'],
  shortcut: ['videoPlay', 'viewer'],
  buy: ['purchase', 'membershipJoin'],
  membershipJoin: ['membershipLeave', 'buy'],
  membershipLeave: ['membershipJoin', 'purchase'],
  video: ['series', 'encode'],
  audio: ['sale', 'playlist'],
  blog: ['sale', 'aiConnect'],
  comic: ['sale', 'series'],
  picture: ['sale', 'hashtag'],
  chat: ['chatTalk', 'sale'],
  channel: ['series', 'membershipOpen'],
  series: ['channel', 'playlist'],
  playlist: ['audio', 'series'],
  follow: ['subscribe', 'notification'],
  subscribe: ['follow', 'channel'],
  comment: ['share', 'quip'],
  share: ['quip', 'comment'],
  quip: ['follow', 'share'],
  related: ['series', 'hashtag'],
  notice: ['notification'],
  searchTag: ['custom'],
  watch: ['custom'],
  planCompare: ['planApply', 'planChange'],
  planApply: ['planCompare', 'planPayment'],
  planChange: ['planCompare', 'planCancel'],
  planPayment: ['planChange'],
  planCancel: ['planResume', 'planCompare'],
  planResume: ['planCompare'],
  firstPost: ['signup', 'publish'],
  publish: ['hashtag', 'membershipLimited'],
  hashtag: ['related', 'publish'],
  quickReference: ['firstPost', 'publish'],
  manageView: ['manageSearch', 'manageSort'],
  manageSearch: ['manageSort', 'manageEdit'],
  manageSort: ['manageSearch', 'analytics'],
  manageEdit: ['publish', 'encode'],
  encode: ['video', 'audio'],
  purchase: ['earning', 'sale'],
  analytics: ['analyticsRange', 'analyticsAi'],
  analyticsRange: ['analytics', 'analyticsAi'],
  analyticsAi: ['analyticsRange', 'aiConnect'],
  sale: ['saleStop', 'earning'],
  saleStop: ['sale', 'earning'],
  earning: ['sale', 'membershipOpen'],
  membershipOpen: ['membershipLimited', 'membershipEdit'],
  membershipLimited: ['membershipEdit', 'publish'],
  membershipEdit: ['membershipLimited', 'earning'],
  adShare: ['purchase', 'advertiseApply'],
  advertiseApply: ['advertiseOne', 'adShare'],
  advertiseOne: ['advertiseApply', 'custom'],
  seller: ['sale', 'membershipOpen'],
  gemini: ['aiConnect'],
  openai: ['aiConnect'],
  claude: ['aiConnect'],
}
