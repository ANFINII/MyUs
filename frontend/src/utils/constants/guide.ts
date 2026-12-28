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
