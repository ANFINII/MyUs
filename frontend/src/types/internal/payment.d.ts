export interface Plan {
  name: string
  features: PlanFeature[]
}

export interface PlanFeature {
  key: 'individualAds' | 'hideGlobalAds' | 'paidContent' | 'highPriced' | 'longHires' | 'playlist' | 'series' | 'aiChat' | 'basic' | 'mediaPost' | 'paidChat' | 'withAds' | 'videoUpload' | 'live' | 'membership' | 'analytics'
  count?: number
  value?: string
  isDetailOnly?: boolean
}

export type PurchaseKind = 'read' | 'download' | 'hires' | 'chat' | 'plan' | 'planChange' | 'advertise'
