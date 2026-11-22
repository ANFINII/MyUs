import { SKIP_SECONDS } from 'utils/functions/media/common'
import { clearResumeTime, getResumeTime, saveResumeTime, sceneCount, sceneInterval } from 'utils/functions/media/video'
import { Player } from './type'

type SkipDirection = 'backward' | 'forward'

export interface ResumeLabels {
  message: (time: number) => string
  play: string
  close: string
}

const FLASH_MS = 450
const DOUBLE_TAP_MS = 300
const VOLUME_STEP = 0.1
const RESUME_MIN_SECONDS = 10
const RESUME_SAVE_SECONDS = 5
const SCENE_COLUMNS = 10
const SCENE_WIDTH = 160
const SCENE_HEIGHT = 90
const IGNORE_SELECTOR = '.vjs-control-bar, .vjs-settings-menu, .vjs-speed-submenu, .vjs-quality-submenu, .vjs-resume, .vjs-big-play-button'

const flashSkip = (player: Player, direction: SkipDirection): void => {
  const flash = player.el().querySelector(`.vjs-skip-flash-${direction}`)
  if (!flash) return
  flash.classList.add('vjs-skip-flash-active')
  player.setTimeout(() => flash.classList.remove('vjs-skip-flash-active'), FLASH_MS)
}

const skipVideo = (player: Player, direction: SkipDirection): void => {
  const current = player.currentTime() ?? 0
  const duration = player.duration() ?? 0
  const next = direction === 'backward' ? current - SKIP_SECONDS : current + SKIP_SECONDS
  player.currentTime(Math.max(0, Math.min(duration, next)))
  flashSkip(player, direction)
}

export function videoHotkeys(this: Player, event: KeyboardEvent): void {
  const key = event.key.toLowerCase()
  if (key === ' ' || key === 'k') {
    if (this.paused()) this.play()?.catch(() => {})
    else this.pause()
  } else if (key === 'arrowleft' || key === 'j') {
    skipVideo(this, 'backward')
  } else if (key === 'arrowright' || key === 'l') {
    skipVideo(this, 'forward')
  } else if (key === 'arrowup' || key === 'arrowdown') {
    const step = key === 'arrowup' ? VOLUME_STEP : -VOLUME_STEP
    this.volume(Math.max(0, Math.min(1, (this.volume() ?? 0) + step)))
  } else if (key === 'm') {
    this.muted(!this.muted())
  } else if (key === 'f') {
    if (this.isFullscreen()) this.exitFullscreen()
    else this.requestFullscreen()
  } else {
    return
  }
  event.preventDefault()
}

export const addSkipControl = (player: Player, label: string): void => {
  const el = player.el() as HTMLElement
  const directions: SkipDirection[] = ['backward', 'forward']
  directions.forEach((direction) => {
    const flash = document.createElement('div')
    flash.className = `vjs-skip-flash vjs-skip-flash-${direction}`
    flash.textContent = label
    el.appendChild(flash)
  })

  const skipAt = (clientX: number): void => {
    const rect = el.getBoundingClientRect()
    skipVideo(player, clientX - rect.left < rect.width / 2 ? 'backward' : 'forward')
  }

  el.addEventListener('dblclick', (e) => {
    if ((e.target as HTMLElement).closest(IGNORE_SELECTOR)) return
    skipAt(e.clientX)
  })

  let lastTap = 0
  el.addEventListener('touchend', (e) => {
    const touch = e.changedTouches[0]
    if (!touch || (e.target as HTMLElement).closest(IGNORE_SELECTOR)) return
    const now = Date.now()
    if (now - lastTap < DOUBLE_TAP_MS) {
      e.preventDefault()
      skipAt(touch.clientX)
      lastTap = 0
      return
    }
    lastTap = now
  })
}

export const addResume = (player: Player, ulid: string, labels: ResumeLabels): void => {
  const el = player.el()
  const box = document.createElement('div')
  box.className = 'vjs-resume vjs-hidden'
  const message = document.createElement('span')
  const playButton = document.createElement('button')
  playButton.type = 'button'
  playButton.className = 'vjs-resume-play'
  playButton.textContent = labels.play
  const closeButton = document.createElement('button')
  closeButton.type = 'button'
  closeButton.className = 'vjs-resume-close'
  closeButton.setAttribute('aria-label', labels.close)
  closeButton.textContent = '×'
  box.append(message, playButton, closeButton)
  el.appendChild(box)

  const hide = (): void => box.classList.add('vjs-hidden')
  const savedTime = getResumeTime(ulid)

  player.one('loadedmetadata', () => {
    const duration = player.duration() ?? 0
    if (savedTime < RESUME_MIN_SECONDS || savedTime > duration - RESUME_MIN_SECONDS) return
    message.textContent = labels.message(savedTime)
    box.classList.remove('vjs-hidden')
  })

  playButton.addEventListener('click', () => {
    player.currentTime(savedTime)
    player.play()?.catch(() => {})
    hide()
  })
  closeButton.addEventListener('click', hide)

  let lastSaved = 0
  player.on('timeupdate', () => {
    const current = player.currentTime() ?? 0
    if (current >= savedTime) hide()
    if (Math.abs(current - lastSaved) < RESUME_SAVE_SECONDS) return
    lastSaved = current
    if (current >= RESUME_MIN_SECONDS) saveResumeTime(ulid, current)
  })
  player.on('pause', () => {
    const current = player.currentTime() ?? 0
    if (current >= RESUME_MIN_SECONDS) saveResumeTime(ulid, current)
  })
  player.on('ended', () => clearResumeTime(ulid))
}

export const addScenePreview = (player: Player, scene: string): void => {
  const el = player.el()
  const progress = el.querySelector('.vjs-progress-control') as HTMLElement | null
  const mouseDisplay = progress?.querySelector('.vjs-mouse-display')
  if (!progress || !mouseDisplay) return

  const image = new Image()
  image.addEventListener('load', () => {
    const preview = document.createElement('div')
    preview.className = 'vjs-scene-preview'
    preview.style.backgroundImage = `url("${scene}")`
    mouseDisplay.appendChild(preview)

    progress.addEventListener('mousemove', (e) => {
      const rect = progress.getBoundingClientRect()
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      const duration = player.duration() ?? 0
      const index = Math.max(0, Math.min(sceneCount(duration) - 1, Math.floor((ratio * duration) / sceneInterval(duration))))
      const x = (index % SCENE_COLUMNS) * SCENE_WIDTH
      const y = Math.floor(index / SCENE_COLUMNS) * SCENE_HEIGHT
      preview.style.backgroundPosition = `-${x}px -${y}px`
    })
  })
  image.src = scene
}
