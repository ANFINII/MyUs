import { UserNotificationIn } from 'api/schema/user/setting'

export type NotificationKey = Exclude<keyof UserNotificationIn, 'chatSound'>

export const notificationKeys: NotificationKey[] = ['isVideo', 'isAudio', 'isBlog', 'isComic', 'isPicture', 'isChat', 'isFollow', 'isReply', 'isMention', 'isLike', 'isViews', 'isRelation']
