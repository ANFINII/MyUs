import { createPlayer } from '@videojs/react'
import { audioFeatures } from '@videojs/react/audio'

export const { Player, usePlayer } = createPlayer({ features: audioFeatures })
