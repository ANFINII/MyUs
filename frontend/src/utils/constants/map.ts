import { BarColor, MediaPath, MediaType, PlayerColor, ReactionEmoji } from 'utils/constants/enum'

export const mediaTypeMap: Record<MediaPath, MediaType> = {
  [MediaPath.Video]: MediaType.Video,
  [MediaPath.Audio]: MediaType.Audio,
  [MediaPath.Blog]: MediaType.Blog,
  [MediaPath.Comic]: MediaType.Comic,
  [MediaPath.Picture]: MediaType.Picture,
  [MediaPath.Chat]: MediaType.Chat,
}

export const mediaPathMap: Record<MediaType, MediaPath> = {
  [MediaType.Video]: MediaPath.Video,
  [MediaType.Audio]: MediaPath.Audio,
  [MediaType.Blog]: MediaPath.Blog,
  [MediaType.Comic]: MediaPath.Comic,
  [MediaType.Picture]: MediaPath.Picture,
  [MediaType.Chat]: MediaPath.Chat,
}

export const barColorMap: Record<BarColor, string> = {
  [BarColor.Default]: 'rgb(50, 150, 255)',
  [BarColor.Cyan]: 'rgb(20, 150, 195)',
  [BarColor.Aurora]: 'linear-gradient(60deg, rgb(0, 0, 50) 0%, rgb(10, 115, 120) 60%, rgb(255, 0, 130) 100%)',
}

export const playerColorMap: Record<PlayerColor, string> = {
  [PlayerColor.Default]: 'rgb(20, 150, 195)',
  [PlayerColor.Red]: 'rgb(200, 40, 60)',
  [PlayerColor.Orange]: 'rgb(230, 110, 20)',
  [PlayerColor.Yellow]: 'rgb(245, 200, 30)',
  [PlayerColor.Green]: 'rgb(30, 150, 90)',
  [PlayerColor.Blue]: 'rgb(30, 90, 200)',
  [PlayerColor.Purple]: 'rgb(130, 55, 175)',
  [PlayerColor.Pink]: 'rgb(235, 140, 170)',
  [PlayerColor.Gold]: 'rgb(190, 145, 40)',
  [PlayerColor.White]: 'rgb(245, 245, 245)',
  [PlayerColor.Gray]: 'rgb(90, 95, 105)',
  [PlayerColor.Black]: 'rgb(20, 20, 20)',
}

export const reactionEmojiMap: Record<ReactionEmoji, string> = {
  [ReactionEmoji.ThumbsUp]: '👍',
  [ReactionEmoji.Clap]: '👏',
  [ReactionEmoji.Hands]: '🙌',
  [ReactionEmoji.Pray]: '🙏',
  [ReactionEmoji.Ok]: '👌',
  [ReactionEmoji.Muscle]: '💪',
  [ReactionEmoji.Heart]: '❤️',
  [ReactionEmoji.Party]: '🎉',
  [ReactionEmoji.Fire]: '🔥',
  [ReactionEmoji.Sparkles]: '✨',
  [ReactionEmoji.Hundred]: '💯',
  [ReactionEmoji.Eyes]: '👀',
  [ReactionEmoji.Laugh]: '😂',
  [ReactionEmoji.Surprise]: '😮',
  [ReactionEmoji.HeartEyes]: '😍',
  [ReactionEmoji.Pleading]: '🥺',
  [ReactionEmoji.Cry]: '😢',
  [ReactionEmoji.Thinking]: '🤔',
}

export const analyticsCardGroupMap: Record<string, string> = {
  impression: 'reach',
  ctr: 'reach',
  view: 'reach',
  userpage: 'reach',
  watch: 'watch',
  average: 'watch',
  like: 'reaction',
  comment: 'reaction',
  newViewer: 'viewer',
  returningViewer: 'viewer',
  subscriber: 'viewer',
  follower: 'viewer',
  earning: 'earning',
}

export const analyticsCardTabMap: Record<string, string> = {
  impression: 'reach',
  ctr: 'reach',
  view: 'reach',
  userpage: 'reach',
  watch: 'watch',
  average: 'watch',
  newViewer: 'watch',
  returningViewer: 'watch',
  like: 'growth',
  comment: 'growth',
  subscriber: 'growth',
  follower: 'growth',
  earning: 'earning',
}
