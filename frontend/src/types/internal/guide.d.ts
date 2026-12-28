import { GuideGroupKey } from 'utils/constants/guide'

export interface GuideText {
  title: string
  lead: string
  need?: Record<string, string>
  steps?: Record<string, string>
  termsTitle?: string
  terms?: Record<string, { name: string; text: string }>
  tips?: Record<string, string>
  media?: Record<string, string>
  liveSteps?: Record<string, string>
  liveTips?: Record<string, string>
}

export type GuideFolds = Partial<Record<GuideGroupKey, boolean>>
