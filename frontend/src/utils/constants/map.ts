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
  [PlayerColor.Teal]: 'rgb(0, 135, 180)',
  [PlayerColor.Ocean]: 'rgb(0, 120, 190)',
  [PlayerColor.Turquoise]: 'rgb(0, 140, 160)',
  [PlayerColor.DeepTeal]: 'rgb(0, 100, 140)',
  [PlayerColor.TealGradient]: 'linear-gradient(90deg, rgb(0, 100, 145) 0%, rgb(0, 135, 180) 100%)',
  [PlayerColor.Jade]: 'rgb(10, 115, 120)',
  [PlayerColor.Black]: 'rgb(20, 20, 20)',
  [PlayerColor.Aurora]: 'linear-gradient(60deg, rgb(0, 0, 50) 0%, rgb(10, 115, 120) 60%, rgb(255, 0, 130) 100%)',
  [PlayerColor.AuroraReverse]: 'linear-gradient(60deg, rgb(255, 0, 130) 0%, rgb(10, 115, 120) 40%, rgb(0, 0, 50) 100%)',
  [PlayerColor.Blue]: 'rgb(30, 90, 200)',
  [PlayerColor.Purple]: 'rgb(90, 50, 160)',
  [PlayerColor.Sky]: 'rgb(50, 150, 255)',
  [PlayerColor.Cobalt]: 'rgb(0, 80, 180)',
}

export const barColorMap: Record<BarColor, string> = {
  [BarColor.Default]: 'rgb(50, 150, 255)',
  [BarColor.Cyan]: 'rgb(20, 150, 195)',
  [BarColor.Aurora]: 'linear-gradient(60deg, rgb(0, 0, 50) 0%, rgb(10, 115, 120) 60%, rgb(255, 0, 130) 100%)',
}
