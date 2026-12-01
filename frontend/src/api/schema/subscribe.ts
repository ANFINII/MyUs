export interface SubscribeIn {
  channelUlid: string
  isSubscribe: boolean
}

export interface SubscribeOut {
  subscriberCount: number
  isSubscribe: boolean
}
