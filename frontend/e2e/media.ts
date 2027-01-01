/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { BACKEND_DIR, UV, backendEnv } from './env'

export const ffmpeg = (path: string, args: string[]): string => {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, path])
  return path
}

export const runEncoder = (args: string[]): void => {
  execFileSync(UV, ['run', 'python', 'manage.py', 'encode_videos', ...args], { cwd: BACKEND_DIR, env: { ...process.env, ...backendEnv }, stdio: 'pipe' })
}

export const encodeAll = (): void => runEncoder(['--exit-idle', '--limit', '10', '--interval', '0'])
