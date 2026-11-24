import { BarColor, MediaType, PlayerColor } from 'utils/constants/enum'

export const mediaTypeMap: Record<string, MediaType> = {
  Video: MediaType.Video,
  Audio: MediaType.Audio,
  Blog: MediaType.Blog,
  Comic: MediaType.Comic,
  Picture: MediaType.Picture,
}

export const playerColorMap: Record<PlayerColor, string> = {
  [PlayerColor.Default]: 'rgb(20, 150, 195)',
  [PlayerColor.Black]: 'rgb(20, 20, 20)',
  [PlayerColor.Blue]: 'rgb(30, 90, 200)',
  [PlayerColor.Purple]: 'rgb(90, 50, 160)',
  [PlayerColor.Sky]: 'rgb(50, 150, 255)',
}

export const barColorMap: Record<BarColor, string> = {
  [BarColor.Default]: 'rgb(50, 150, 255)',
  [BarColor.Cyan]: 'rgb(20, 150, 195)',
  [BarColor.Aurora]: 'linear-gradient(60deg, rgb(0, 0, 50) 0%, rgb(10, 115, 120) 60%, rgb(255, 0, 130) 100%)',
}
