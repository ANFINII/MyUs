import { Plan } from 'types/internal/payment'

export const PLATFORM_FEE_RATE = 17
export const CREATOR_RATE = 100 - PLATFORM_FEE_RATE

export const plans: Plan[] = [
  {
    name: 'Basic',
    features: [
      { key: 'basic', isDetailOnly: true },
      { key: 'mediaPost', isDetailOnly: true },
      { key: 'videoUpload', value: '10GB', isDetailOnly: true },
      { key: 'series' },
      { key: 'aiChat' },
      { key: 'playlist', isDetailOnly: true },
      { key: 'individualAds', count: 1 },
    ],
  },
  {
    name: 'Standard',
    features: [
      { key: 'basic', isDetailOnly: true },
      { key: 'mediaPost', isDetailOnly: true },
      { key: 'videoUpload', value: '20GB', isDetailOnly: true },
      { key: 'series' },
      { key: 'aiChat' },
      { key: 'playlist', isDetailOnly: true },
      { key: 'individualAds', count: 2 },
      { key: 'hideGlobalAds' },
      { key: 'paidContent' },
      { key: 'paidChat', isDetailOnly: true },
    ],
  },
  {
    name: 'Premium',
    features: [
      { key: 'basic', isDetailOnly: true },
      { key: 'mediaPost', isDetailOnly: true },
      { key: 'videoUpload', value: '30GB', isDetailOnly: true },
      { key: 'live' },
      { key: 'series' },
      { key: 'aiChat' },
      { key: 'playlist', isDetailOnly: true },
      { key: 'individualAds', count: 3 },
      { key: 'hideGlobalAds' },
      { key: 'paidContent' },
      { key: 'paidChat', isDetailOnly: true },
      { key: 'highPriced', isDetailOnly: true },
      { key: 'longHires', isDetailOnly: true },
      { key: 'membership' },
      { key: 'analytics' },
    ],
  },
  {
    name: 'Free',
    features: [{ key: 'basic' }, { key: 'mediaPost', isDetailOnly: true }, { key: 'playlist', count: 3 }, { key: 'withAds' }, { key: 'videoUpload', value: '5GB', isDetailOnly: true }],
  },
]
