export interface Plan {
  name: string
  features: PlanFeature[]
}

export interface PlanFeature {
  key: 'individualAds' | 'hideGlobalAds' | 'videoAdsOff' | 'paidContent' | 'highPriced' | 'longHires' | 'playlist' | 'series' | 'aiChat' | 'basic' | 'mediaPost' | 'paidChat' | 'withAds' | 'videoUpload' | 'membership' | 'analytics'
  count?: number
  value?: string
  isDetailOnly?: boolean
}

export type PurchaseKind = 'read' | 'download' | 'chat' | 'plan' | 'planChange'
